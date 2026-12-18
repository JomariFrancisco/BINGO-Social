import { BINGO_LETTERS, NUMBERS_PER_LETTER, TOTAL_NUMBERS } from "../data/bingoNumbers.js";
import { DEFAULT_PATTERN_ID } from "../data/bingoPatterns.js";
import { getGamePatterns, normalizePatternCatalog } from "./patternManagement.js";

export const STORAGE_KEY = "bingo-game-state";
export const SETTINGS_KEY = "bingo-admin-settings";
const STORAGE_VERSION = 1;

export const isValidBingoNumber = (number) =>
  Number.isInteger(number) && number >= 1 && number <= TOTAL_NUMBERS;

// 1-15 => B, 16-30 => I, 31-45 => N, 46-60 => G, 61-75 => O
export function getBingoLetter(number) {
  if (!isValidBingoNumber(number)) return "";
  return BINGO_LETTERS[Math.floor((number - 1) / NUMBERS_PER_LETTER)];
}

// 5 => "B5", 52 => "G52"
export function formatBingoNumber(number) {
  const letter = getBingoLetter(number);
  return letter ? `${letter}${number}` : "";
}

export const createInitialState = () => ({
  selectedPattern: DEFAULT_PATTERN_ID,
  customPatterns: [],
  defaultPatternOverrides: [],
  wonPatternIds: [],
  winnerNames: {},
  winnerAnnouncement: null,
  calledNumbersByPattern: { [DEFAULT_PATTERN_ID]: [] },
  calledNumbers: [],
  lastCalledNumber: null,
});

// Cleans anything read from storage or received from another tab.
export function normalizeGameState(rawState) {
  if (!rawState || typeof rawState !== "object") return createInitialState();

  const catalog = normalizePatternCatalog(rawState);
  const patterns = getGamePatterns(catalog);
  const patternExists = patterns.some((pattern) => pattern.id === rawState.selectedPattern);
  const selectedPattern = patternExists ? rawState.selectedPattern : DEFAULT_PATTERN_ID;
  const validPatternIds = new Set([DEFAULT_PATTERN_ID, ...patterns.map((pattern) => pattern.id)]);
  const rawCallsByPattern = rawState.calledNumbersByPattern
    && typeof rawState.calledNumbersByPattern === "object"
    && !Array.isArray(rawState.calledNumbersByPattern)
    ? rawState.calledNumbersByPattern
    : {};
  const cleanCalls = (numbers) => {
    const seen = new Set();
    return Array.isArray(numbers)
      ? numbers.filter((number) => {
          if (!isValidBingoNumber(number) || seen.has(number)) return false;
          seen.add(number);
          return true;
        })
      : [];
  };
  const calledNumbersByPattern = Object.fromEntries(
    Object.entries(rawCallsByPattern)
      .filter(([patternId]) => validPatternIds.has(patternId))
      .map(([patternId, numbers]) => [patternId, cleanCalls(numbers)])
  );
  // Migrate older saves by assigning their current calls to the active pattern.
  if (!Object.hasOwn(calledNumbersByPattern, selectedPattern)) {
    calledNumbersByPattern[selectedPattern] = cleanCalls(rawState.calledNumbers);
  }
  const calledNumbers = calledNumbersByPattern[selectedPattern];
  const wonPatternIds = Array.isArray(rawState.wonPatternIds)
    ? [...new Set(rawState.wonPatternIds.filter((patternId) => patterns.some((pattern) => pattern.id === patternId)))]
    : [];
  const winnerNames = wonPatternIds.reduce((names, patternId) => {
    const name = typeof rawState.winnerNames?.[patternId] === "string"
      ? rawState.winnerNames[patternId].trim().slice(0, 100)
      : "";
    if (name) names[patternId] = name;
    return names;
  }, {});
  const winnerAnnouncement = rawState.winnerAnnouncement
    && wonPatternIds.includes(rawState.winnerAnnouncement.patternId)
    && typeof rawState.winnerAnnouncement.winnerName === "string"
    ? {
        patternId: rawState.winnerAnnouncement.patternId,
        winnerName: rawState.winnerAnnouncement.winnerName.trim().slice(0, 100),
      }
    : null;

  return {
    ...catalog,
    selectedPattern,
    wonPatternIds,
    winnerNames,
    winnerAnnouncement: winnerAnnouncement?.winnerName ? winnerAnnouncement : null,
    calledNumbersByPattern,
    calledNumbers,
    lastCalledNumber: calledNumbers.length > 0 ? calledNumbers[calledNumbers.length - 1] : null,
  };
}

export function loadGameState() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return createInitialState();

    const savedState = JSON.parse(stored);
    const state = normalizeGameState(savedState);

    // Older saves may contain the automatic Horizontal Line selection.
    // Clear that selection once, preserving numbers and future admin choices.
    if (savedState?.version !== STORAGE_VERSION) {
      const calledNumbers = state.calledNumbers;
      state.selectedPattern = DEFAULT_PATTERN_ID;
      state.calledNumbersByPattern = {
        ...state.calledNumbersByPattern,
        [DEFAULT_PATTERN_ID]: calledNumbers,
      };
      state.calledNumbers = calledNumbers;
      state.lastCalledNumber = calledNumbers.at(-1) ?? null;
      saveGameState(state);
    } else if (!savedState.calledNumbersByPattern) {
      saveGameState(state);
    }

    return state;
  } catch {
    return createInitialState();
  }
}

export function saveGameState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, version: STORAGE_VERSION }));
    return true;
  } catch {
    // Storage may be full or blocked; the game keeps working in memory.
    return false;
  }
}

export function loadAdminSettings() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(SETTINGS_KEY));
    return { confirmBeforeCalling: Boolean(stored?.confirmBeforeCalling) };
  } catch {
    return { confirmBeforeCalling: false };
  }
}

export function saveAdminSettings(settings) {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors.
  }
}
