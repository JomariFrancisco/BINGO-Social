import { bingoPatterns, DEFAULT_PATTERN_ID, getPatternById } from "../data/bingoPatterns.js";

// Adapt the original catalog without changing its designs, IDs, order or labels.
export const defaultPatterns = bingoPatterns.map((pattern) => {
  const separator = pattern.name.indexOf(" - ");
  return {
    id: pattern.id,
    name: separator < 0 ? pattern.name : pattern.name.slice(0, separator),
    prize: separator < 0 ? pattern.name : pattern.name.slice(separator + 3),
    cells: [...pattern.cells],
    type: "default",
  };
});
const defaultIds = new Set(defaultPatterns.map((pattern) => pattern.id));
let customIdSequence = 0;

// LAN HTTP pages may not expose randomUUID. getRandomValues works there too.
export function createCustomPatternId() {
  let randomPart;
  if (globalThis.crypto?.getRandomValues) {
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
    randomPart = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  } else {
    randomPart = Math.random().toString(36).slice(2);
  }
  customIdSequence += 1;
  return `custom-${Date.now().toString(36)}-${randomPart}-${customIdSequence.toString(36)}`;
}
export const CELL_ERROR = "Please select at least one cell for the BINGO pattern.";
export const getPatternLabel = (pattern) => [...new Set([pattern.name, pattern.prize].filter(Boolean))].join(" - ");
export const getAdminPatternLabel = (pattern) => getPatternLabel(pattern) || "Unnamed Pattern";

export function cleanPatternDraft(draft) {
  if (!draft || !Array.isArray(draft.cells) || draft.cells.length !== 25
    || draft.cells.some((cell) => typeof cell !== "boolean") || !draft.cells.some(Boolean)) return null;
  return {
    name: typeof draft.name === "string" ? draft.name.trim().slice(0, 100) : "",
    prize: typeof draft.prize === "string" ? draft.prize.trim().slice(0, 100) : "",
    cells: [...draft.cells],
  };
}

export function normalizePatternCatalog(raw = {}) {
  const customPatterns = [];
  const defaultPatternOverrides = [];
  const seen = new Set(defaultIds);
  for (const item of Array.isArray(raw.customPatterns) ? raw.customPatterns : []) {
    const draft = cleanPatternDraft(item);
    if (!draft || typeof item.id !== "string" || !item.id.startsWith("custom-")
      || item.id.length > 150 || seen.has(item.id)) continue;
    seen.add(item.id);
    customPatterns.push({ ...draft, id: item.id, type: "custom" });
  }
  const overrideIds = new Set();
  for (const item of Array.isArray(raw.defaultPatternOverrides) ? raw.defaultPatternOverrides : []) {
    const draft = cleanPatternDraft(item);
    if (!draft || !defaultIds.has(item.id) || overrideIds.has(item.id)) continue;
    overrideIds.add(item.id);
    defaultPatternOverrides.push({ ...draft, id: item.id, type: "default" });
  }
  return { customPatterns, defaultPatternOverrides };
}

export function getGamePatterns(state) {
  const { customPatterns, defaultPatternOverrides } = normalizePatternCatalog(state);
  // Default patterns are no longer part of the playable catalog. Keep parsing
  // their legacy overrides so older backups remain readable, but only expose
  // user-created patterns to the game.
  void defaultPatternOverrides;
  return customPatterns;
}

export function findPatternById(patterns, id) {
  return patterns.find((pattern) => pattern.id === id) || getPatternById(DEFAULT_PATTERN_ID);
}

export function savePatternToState(state, draft, id) {
  const fields = cleanPatternDraft(draft);
  if (!fields) return { error: CELL_ERROR };
  const patterns = getGamePatterns(state);
  if (id && !patterns.some((pattern) => pattern.id === id)) {
    return { error: "This pattern no longer exists. Close the editor and try again." };
  }
  const catalog = normalizePatternCatalog(state);
  let patternId = id;
  if (!patternId) {
    do { patternId = createCustomPatternId(); }
    while (patterns.some((pattern) => pattern.id === patternId));
  }
  const isDefault = defaultIds.has(patternId);
  const field = isDefault ? "defaultPatternOverrides" : "customPatterns";
  const pattern = { ...fields, id: patternId, type: isDefault ? "default" : "custom" };
  const existing = catalog[field].some((item) => item.id === patternId);
  catalog[field] = existing
    ? catalog[field].map((item) => item.id === patternId ? pattern : item)
    : [...catalog[field], pattern];
  return { state: { ...state, ...catalog }, patternId };
}

export function deletePatternFromState(state, id) {
  if (defaultIds.has(id)) return { error: "Default patterns cannot be deleted." };
  const catalog = normalizePatternCatalog(state);
  if (!catalog.customPatterns.some((pattern) => pattern.id === id)) {
    return { error: "This custom pattern no longer exists." };
  }
  const winnerNames = { ...state.winnerNames };
  delete winnerNames[id];
  const calledNumbersByPattern = { ...(state.calledNumbersByPattern || {}) };
  delete calledNumbersByPattern[id];
  const selectedPattern = state.selectedPattern === id ? DEFAULT_PATTERN_ID : state.selectedPattern;
  const calledNumbers = state.selectedPattern === id
    ? calledNumbersByPattern[DEFAULT_PATTERN_ID]
      ?? (state.calledNumbersByPattern ? [] : state.calledNumbers)
    : state.calledNumbers;
  return {
    state: {
      ...state,
      ...catalog,
      customPatterns: catalog.customPatterns.filter((pattern) => pattern.id !== id),
      selectedPattern,
      calledNumbersByPattern,
      calledNumbers,
      lastCalledNumber: calledNumbers.at(-1) ?? null,
      wonPatternIds: (state.wonPatternIds || []).filter((patternId) => patternId !== id),
      winnerNames,
      winnerAnnouncement: state.winnerAnnouncement?.patternId === id ? null : state.winnerAnnouncement,
    },
  };
}

export function restoreDefaultPatternInState(state, id) {
  if (!defaultIds.has(id)) return { error: "Only default patterns can be restored." };
  return {
    state: {
      ...state,
      ...normalizePatternCatalog(state),
      defaultPatternOverrides: (state.defaultPatternOverrides || []).filter((pattern) => pattern.id !== id),
    },
  };
}
