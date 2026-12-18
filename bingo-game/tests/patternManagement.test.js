import assert from "node:assert/strict";
import { test } from "node:test";
import { bingoPatterns, DEFAULT_PATTERN_ID } from "../src/data/bingoPatterns.js";
import { createInitialState, normalizeGameState } from "../src/utils/bingoUtils.js";
import {
  CELL_ERROR, getGamePatterns, getPatternLabel, savePatternToState,
  deletePatternFromState, restoreDefaultPatternInState, normalizePatternCatalog,
} from "../src/utils/patternManagement.js";

const cells = Array.from({ length: 25 }, (_, index) => index === 0 || index === 24);
const draft = { name: "", prize: "", cells };

test("all 15 defaults preserve original IDs, order, layouts and displayed labels", () => {
  const patterns = getGamePatterns(createInitialState());
  assert.equal(patterns.length, 15);
  patterns.forEach((pattern, index) => {
    assert.equal(pattern.id, bingoPatterns[index].id);
    assert.equal(pattern.type, "default");
    assert.equal(getPatternLabel(pattern), bingoPatterns[index].name);
    assert.deepEqual(pattern.cells, bingoPatterns[index].cells);
  });
});

test("blank optional fields save; duplicate names receive independent unique IDs", () => {
  const first = savePatternToState(createInitialState(), draft);
  const second = savePatternToState(first.state, draft);
  assert.notEqual(first.patternId, second.patternId);
  assert.equal(second.state.customPatterns.length, 2);
  assert.equal(second.state.customPatterns[0].name, "");
  assert.equal(second.state.customPatterns[0].prize, "");
  assert.equal(getPatternLabel(second.state.customPatterns[0]), "");
});

test("custom IDs work without randomUUID on LAN HTTP and without Web Crypto", () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "crypto");
  try {
    Object.defineProperty(globalThis, "crypto", { value: undefined, configurable: true });
    const first = savePatternToState(createInitialState(), draft);
    const second = savePatternToState(first.state, draft);
    assert.equal(second.state.customPatterns.length, 2);
    assert.notEqual(first.patternId, second.patternId);
  } finally {
    Object.defineProperty(globalThis, "crypto", descriptor);
  }
});

test("invalid or empty grids cannot be saved", () => {
  for (const invalid of [[], Array(24).fill(true), Array(25).fill(false), Array(25).fill("true")]) {
    assert.equal(savePatternToState(createInitialState(), { ...draft, cells: invalid }).error, CELL_ERROR);
  }
});

test("custom edits retain ID, active selection, calls and winner status", () => {
  const created = savePatternToState(createInitialState(), draft);
  const current = { ...created.state, selectedPattern: created.patternId, calledNumbers: [1, 75],
    lastCalledNumber: 75, wonPatternIds: [created.patternId], winnerNames: { [created.patternId]: "Winner" } };
  const result = savePatternToState(current, { ...draft, name: "  Diamond  ", prize: "  Gift Pack  ",
    cells: Array(25).fill(true) }, created.patternId);
  assert.equal(result.state.customPatterns[0].name, "Diamond");
  assert.equal(result.state.customPatterns[0].prize, "Gift Pack");
  assert.equal(result.state.selectedPattern, created.patternId);
  assert.deepEqual(result.state.calledNumbers, [1, 75]);
  assert.deepEqual(result.state.wonPatternIds, [created.patternId]);
  assert.equal(result.state.winnerNames[created.patternId], "Winner");
  assert.deepEqual(current.customPatterns[0].cells, cells);
});

test("default overrides are reversible and never mutate the original catalog", () => {
  const before = JSON.stringify(bingoPatterns);
  const id = bingoPatterns[0].id;
  const changed = savePatternToState(createInitialState(), { ...draft, name: "Edited Default", prize: "Test" }, id);
  assert.equal(changed.state.defaultPatternOverrides.length, 1);
  assert.equal(getGamePatterns(changed.state)[0].name, "Edited Default");
  assert.ok(deletePatternFromState(changed.state, id).error);
  assert.equal(JSON.stringify(bingoPatterns), before);
  const restored = restoreDefaultPatternInState(changed.state, id);
  assert.deepEqual(getGamePatterns(restored.state), getGamePatterns(createInitialState()));
});

test("deleting a selected winning custom pattern clears references but preserves calls and defaults", () => {
  const created = savePatternToState(createInitialState(), draft);
  const id = created.patternId;
  const result = deletePatternFromState({ ...created.state, selectedPattern: id, calledNumbers: [3, 42],
    wonPatternIds: [id], winnerNames: { [id]: "Test" }, winnerAnnouncement: { patternId: id, winnerName: "Test" } }, id);
  assert.equal(result.state.selectedPattern, DEFAULT_PATTERN_ID);
  assert.equal(result.state.winnerAnnouncement, null);
  assert.deepEqual(result.state.wonPatternIds, []);
  assert.deepEqual(result.state.winnerNames, {});
  assert.deepEqual(result.state.calledNumbers, [3, 42]);
  assert.equal(getGamePatterns(result.state).length, 15);
});

test("saved custom selection and announcement survive normalization and serialization", () => {
  const created = savePatternToState(createInitialState(), { ...draft, prize: "Prize" });
  const id = created.patternId;
  const active = normalizeGameState(JSON.parse(JSON.stringify({ ...created.state, selectedPattern: id })));
  assert.equal(active.selectedPattern, id);
  const winner = normalizeGameState({ ...active, wonPatternIds: [id], winnerNames: { [id]: "Ana" },
    winnerAnnouncement: { patternId: id, winnerName: "Ana" } });
  assert.deepEqual(winner.winnerAnnouncement, { patternId: id, winnerName: "Ana" });
  assert.equal(winner.selectedPattern, DEFAULT_PATTERN_ID);
  assert.equal(winner.customPatterns.length, 1);
});

test("old saves still contain all defaults and keep existing calls and winner locks", () => {
  const old = { selectedPattern: "letter-x", calledNumbers: [1, 16, 31, 46, 61], wonPatternIds: ["letter-t"] };
  const state = normalizeGameState(old);
  assert.equal(getGamePatterns(state).length, 15);
  assert.equal(state.selectedPattern, "letter-x");
  assert.deepEqual(state.calledNumbers, old.calledNumbers);
  assert.deepEqual(state.wonPatternIds, old.wonPatternIds);
});

test("malformed storage cannot replace defaults or introduce duplicate IDs", () => {
  const catalog = normalizePatternCatalog({
    customPatterns: [null, { ...draft, id: "letter-x" }, { ...draft, id: "custom-one" }, { ...draft, id: "custom-one" }],
    defaultPatternOverrides: [{ ...draft, id: "custom-one" }, { ...draft, id: "letter-x", cells: [] }],
  });
  assert.equal(catalog.customPatterns.length, 1);
  assert.equal(catalog.defaultPatternOverrides.length, 0);
  assert.equal(getGamePatterns(catalog).length, 16);
});
