import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_PATTERN_ID } from "../data/bingoPatterns";
import {
  getGamePatterns, findPatternById, savePatternToState,
  deletePatternFromState, restoreDefaultPatternInState,
} from "../utils/patternManagement";
import { BINGO_EVENTS, broadcastEvent, subscribeToBingoEvents } from "../utils/bingoChannel";
import {
  STORAGE_KEY,
  isValidBingoNumber,
  loadGameState,
  normalizeGameState,
  saveGameState,
} from "../utils/bingoUtils";

// Shared by the Admin page (which uses the actions) and the Display page
// (which only reads `gameState`). State is restored from localStorage on load,
// saved on every change, and kept in sync across tabs with BroadcastChannel.
export default function useBingoGame() {
  const [gameState, setGameState] = useState(loadGameState);
  const stateRef = useRef(gameState);
  const patterns = useMemo(() => getGamePatterns(gameState),
    [gameState.customPatterns, gameState.defaultPatternOverrides]);

  const applyState = useCallback((nextState) => {
    stateRef.current = nextState;
    setGameState(nextState);
  }, []);

  const commit = useCallback(
    (nextState, eventType, payload = {}) => {
      applyState(nextState);
      saveGameState(nextState);
      broadcastEvent(eventType, payload, nextState);
    },
    [applyState]
  );

  useEffect(() => {
    const unsubscribe = subscribeToBingoEvents((message) => {
      if (message?.state) applyState(normalizeGameState(message.state));
    });

    // Fallback for browsers without BroadcastChannel support.
    const handleStorage = (event) => {
      if (event.key === STORAGE_KEY || event.key === null) applyState(loadGameState());
    };
    window.addEventListener("storage", handleStorage);

    return () => {
      unsubscribe();
      window.removeEventListener("storage", handleStorage);
    };
  }, [applyState]);

  const callNumber = useCallback(
    (number) => {
      const current = stateRef.current;
      if (current.selectedPattern === DEFAULT_PATTERN_ID
        || !isValidBingoNumber(number)
        || current.calledNumbers.includes(number)) return false;

      commit(
        {
          ...current,
          calledNumbersByPattern: {
            ...current.calledNumbersByPattern,
            [current.selectedPattern]: [...current.calledNumbers, number],
          },
          calledNumbers: [...current.calledNumbers, number],
          lastCalledNumber: number,
        },
        BINGO_EVENTS.NUMBER_CALLED,
        { number }
      );
      return true;
    },
    [commit]
  );

  const undoLastCall = useCallback(() => {
    const current = stateRef.current;
    if (current.calledNumbers.length === 0) return;

    const removedNumber = current.calledNumbers[current.calledNumbers.length - 1];
    const calledNumbers = current.calledNumbers.slice(0, -1);
    const lastCalledNumber = calledNumbers.length > 0 ? calledNumbers[calledNumbers.length - 1] : null;

    commit({
      ...current,
      calledNumbersByPattern: {
        ...current.calledNumbersByPattern,
        [current.selectedPattern]: calledNumbers,
      },
      calledNumbers,
      lastCalledNumber,
    }, BINGO_EVENTS.NUMBER_UNDO, {
      number: removedNumber,
    });
  }, [commit]);

  const setPattern = useCallback(
    (patternId) => {
      const current = stateRef.current;
      const pattern = findPatternById(getGamePatterns(current), patternId);
      if (pattern.id === DEFAULT_PATTERN_ID && patternId !== DEFAULT_PATTERN_ID) return;
      if (pattern.id === current.selectedPattern || current.wonPatternIds.includes(pattern.id)) return;

      const calledNumbersByPattern = {
        ...current.calledNumbersByPattern,
        [current.selectedPattern]: [...current.calledNumbers],
      };
      const calledNumbers = calledNumbersByPattern[pattern.id] || [];
      commit({
        ...current,
        selectedPattern: pattern.id,
        winnerAnnouncement: null,
        calledNumbersByPattern,
        calledNumbers,
        lastCalledNumber: calledNumbers.at(-1) ?? null,
      }, BINGO_EVENTS.PATTERN_CHANGED, { patternId: pattern.id });
    },
    [commit]
  );

  const announceWinner = useCallback((rawWinnerName) => {
    const current = stateRef.current;
    const pattern = findPatternById(getGamePatterns(current), current.selectedPattern);
    const winnerName = typeof rawWinnerName === "string" ? rawWinnerName.trim().slice(0, 100) : "";
    if (!winnerName || pattern.id === DEFAULT_PATTERN_ID || current.wonPatternIds.includes(pattern.id)) return false;

    const wonPatternIds = [...current.wonPatternIds, pattern.id];
    const winnerNames = { ...current.winnerNames, [pattern.id]: winnerName };
    commit(
      {
        ...current,
        wonPatternIds,
        winnerNames,
        winnerAnnouncement: { patternId: pattern.id, winnerName },
      },
      BINGO_EVENTS.WINNER_ANNOUNCED,
      { patternId: pattern.id }
    );
    return true;
  }, [commit]);

  // Clears the called numbers but keeps the selected pattern.
  const resetNumbers = useCallback(() => {
    const current = stateRef.current;
    commit({
      ...current,
      calledNumbersByPattern: { ...current.calledNumbersByPattern, [current.selectedPattern]: [] },
      calledNumbers: [],
      lastCalledNumber: null,
    }, BINGO_EVENTS.RESET_NUMBERS);
  }, [commit]);

  const newGame = useCallback(
    ({ resetPattern = false } = {}) => {
      const current = stateRef.current;
      const calledNumbersByPattern = Object.fromEntries(
        Object.keys(current.calledNumbersByPattern).map((patternId) => [patternId, []])
      );
      calledNumbersByPattern[resetPattern ? DEFAULT_PATTERN_ID : current.selectedPattern] = [];
      commit(
        {
          ...current,
          selectedPattern: resetPattern ? DEFAULT_PATTERN_ID : current.selectedPattern,
          wonPatternIds: [],
          winnerNames: {},
          winnerAnnouncement: null,
          calledNumbersByPattern,
          calledNumbers: [],
          lastCalledNumber: null,
        },
        BINGO_EVENTS.NEW_GAME,
        { resetPattern }
      );
    },
    [commit]
  );

  // Persist edits before publishing them; a failed save stays open in the editor.
  const updateCatalog = useCallback((transition, ...args) => {
    const result = transition(stateRef.current, ...args);
    if (result.error) return result;
    if (!saveGameState(result.state)) {
      return { error: "Patterns could not be saved in this browser. Check local storage and try again." };
    }
    applyState(result.state);
    broadcastEvent(BINGO_EVENTS.PATTERNS_UPDATED, {}, result.state);
    return result;
  }, [applyState]);
  const savePattern = useCallback((draft, id) => updateCatalog(savePatternToState, draft, id), [updateCatalog]);
  const deletePattern = useCallback((id) => updateCatalog(deletePatternFromState, id), [updateCatalog]);
  const restoreDefaultPattern = useCallback((id) => updateCatalog(restoreDefaultPatternInState, id), [updateCatalog]);
  const restoreGame = useCallback((state) => {
    const restored = normalizeGameState(state);
    if (!saveGameState(restored)) return { error: "The backup could not be saved. Your current game has been kept." };
    applyState(restored);
    broadcastEvent(BINGO_EVENTS.PATTERNS_UPDATED, {}, restored);
    return { state: restored };
  }, [applyState]);

  return {
    gameState, patterns, callNumber, undoLastCall, setPattern, announceWinner,
    resetNumbers, newGame, savePattern, deletePattern, restoreDefaultPattern, restoreGame,
  };
}
