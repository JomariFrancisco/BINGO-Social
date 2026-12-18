import { useCallback, useEffect, useState } from "react";
import { Globe, Mail, Phone, RotateCcw } from "lucide-react";
import BingoNumberBoard from "../../components/BingoNumberBoard/BingoNumberBoard.jsx";
import BingoPattern from "../../components/BingoPattern/BingoPattern.jsx";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal.jsx";
import GameControls from "../../components/GameControls/GameControls.jsx";
import LastCalledNumber from "../../components/LastCalledNumber/LastCalledNumber.jsx";
import PatternSelector from "../../components/PatternSelector/PatternSelector.jsx";
import PatternEditor from "../../components/PatternManager/PatternEditor.jsx";
import RecentCalls from "../../components/RecentCalls/RecentCalls.jsx";
import HoldButton from "../../components/kokonutui/hold-button.jsx";
import { Card } from "../../components/ui/card.jsx";
import { Checkbox } from "../../components/ui/checkbox.jsx";
import { Button } from "../../components/ui/button.jsx";
import { Switch } from "../../components/ui/switch.jsx";
import mempcoLogo from "../../assets/mempco-logo.png";
import { TOTAL_NUMBERS } from "../../data/bingoNumbers";
import { DEFAULT_PATTERN_ID } from "../../data/bingoPatterns";
import { findPatternById, getAdminPatternLabel } from "../../utils/patternManagement";
import useBingoGame from "../../hooks/useBingoGame";
import { formatBingoNumber, loadAdminSettings, saveAdminSettings } from "../../utils/bingoUtils";
import "./AdminPage.css";

// Controller page: the admin calls numbers and picks the pattern; the display page follows.
function AdminPage() {
  const {
    gameState, patterns, callNumber, undoLastCall, setPattern, resetNumbers, newGame,
    savePattern, deletePattern,
  } = useBingoGame();
  const [confirmBeforeCalling, setConfirmBeforeCalling] = useState(
    () => loadAdminSettings().confirmBeforeCalling
  );
  // { type: "call", number } | { type: "reset" } | { type: "new-game" } | { type: "delete-pattern", patternId } | null
  const [pendingAction, setPendingAction] = useState(null);
  const [resetPatternOnNewGame, setResetPatternOnNewGame] = useState(false);
  const [isPatternEditorOpen, setIsPatternEditorOpen] = useState(false);
  const [actionError, setActionError] = useState("");

  const activePattern = findPatternById(patterns, gameState.selectedPattern);
  const { calledNumbers, lastCalledNumber } = gameState;
  const allPatternsUsed = patterns.length > 0
    && patterns.every((pattern) => gameState.wonPatternIds.includes(pattern.id));

  useEffect(() => {
    saveAdminSettings({ confirmBeforeCalling });
  }, [confirmBeforeCalling]);

  const handleNumberClick = (number) => {
    if (confirmBeforeCalling) {
      setPendingAction({ type: "call", number });
    } else {
      callNumber(number);
    }
  };

  const handlePrintWinners = () => window.print();

  const closeModal = useCallback(() => {
    setPendingAction(null);
    setResetPatternOnNewGame(false);
    setActionError("");
  }, []);

  const handleConfirm = () => {
    if (pendingAction?.type === "call") callNumber(pendingAction.number);
    if (pendingAction?.type === "reset") resetNumbers();
    if (pendingAction?.type === "new-game") newGame({ resetPattern: resetPatternOnNewGame });
    if (pendingAction?.type === "delete-pattern") {
      const result = deletePattern(pendingAction.patternId);
      if (result?.error) {
        setActionError(result.error);
        return;
      }
    }
    closeModal();
  };

  const patternToDelete = pendingAction?.type === "delete-pattern"
    ? patterns.find((pattern) => pattern.id === pendingAction.patternId)
    : null;

  const modalContent = {
    call: {
      title: pendingAction?.type === "call" ? `Call ${formatBingoNumber(pendingAction.number)}?` : "",
      message: "This number will appear on the display screen right away.",
      confirmLabel: "CALL NUMBER",
      tone: "default",
    },
    reset: {
      title: "Reset all called numbers?",
      message: "This will clear the current game numbers.",
      confirmLabel: "RESET",
      tone: "danger",
    },
    "new-game": {
      title: "Start a new game?",
      message: "This will clear all called numbers, recent calls, winner announcements, and the last called number.",
      confirmLabel: "NEW GAME",
      tone: "danger",
    },
    "delete-pattern": {
      title: `Delete ${patternToDelete ? getAdminPatternLabel(patternToDelete) : "pattern"}?`,
      message: "This removes the pattern from the selector. If it is selected or has a winner, its selection and winner record will also be cleared.",
      confirmLabel: "DELETE PATTERN",
      tone: "danger",
    },
  }[pendingAction?.type];

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div className="admin-page__brand">
          <img className="admin-page__logo" src={mempcoLogo} alt="" />
          <h1 className="admin-page__title">BINGO ADMIN CONTROL PANEL</h1>
        </div>
        <a className="admin-page__display-link" href="/" target="_blank" rel="noopener noreferrer"
          onClick={(event) => {
            if (window.bingoDesktop) {
              event.preventDefault();
              window.bingoDesktop.openDisplay();
            }
          }}>
          Open display screen
        </a>
      </header>

      <main className="admin-page__content">
        <div className="admin-page__status">
          <Card className="card admin-page__card admin-page__patterns" aria-labelledby="pattern-selection-title">
            <PatternSelector
              patterns={patterns}
              selectedPatternId={gameState.selectedPattern}
              wonPatternIds={gameState.wonPatternIds}
              onSelect={setPattern}
              onCreate={() => setIsPatternEditorOpen(true)}
              onDelete={(patternId) => {
                setActionError("");
                setPendingAction({ type: "delete-pattern", patternId });
              }}
            />
          </Card>

          <Card className="card admin-page__card admin-page__active-pattern" aria-live="polite">
            <div className="admin-page__active-text">
              <h2 className="section-title">ACTIVE PATTERN</h2>
            </div>
            <div className="admin-page__pattern-preview">
              <BingoPattern pattern={activePattern} size="medium" />
            </div>
            <p className="admin-page__active-name">{getAdminPatternLabel(activePattern)}</p>
          </Card>

          <div className="admin-page__last-called" aria-live="polite">
            <LastCalledNumber number={lastCalledNumber} variant="admin" />
            <p className="admin-page__count">
              {calledNumbers.length} of {TOTAL_NUMBERS} numbers called
            </p>
          </div>
        </div>

        <div className="admin-page__workspace">
          <Card className="card admin-page__card admin-page__numbers" aria-labelledby="bingo-numbers-title">
            <h2 id="bingo-numbers-title" className="section-title admin-page__card-title">
              BINGO NUMBERS
            </h2>
            <div className="admin-page__numbers-layout">
              <BingoNumberBoard
                calledNumbers={calledNumbers}
                lastCalledNumber={lastCalledNumber}
                onNumberClick={handleNumberClick}
                canCallNumbers={activePattern.id !== DEFAULT_PATTERN_ID}
                variant="admin"
              />
              <section className="admin-page__recent-calls" aria-labelledby="recent-calls-title">
                <h3 id="recent-calls-title" className="section-title">RECENT CALLS</h3>
                <RecentCalls calledNumbers={calledNumbers} limit={TOTAL_NUMBERS} />
              </section>
              <GameControls
                canUndo={calledNumbers.length > 0}
                hasNumbers={calledNumbers.length > 0}
                canSetFreeOnly={gameState.selectedPattern !== DEFAULT_PATTERN_ID}
                onUndo={undoLastCall}
                onReset={() => setPendingAction({ type: "reset" })}
                onNewGame={() => setPendingAction({ type: "new-game" })}
                onFreeOnly={() => setPattern(DEFAULT_PATTERN_ID)}
              >
                <div className="admin-page__call-toggle">
                  <Switch
                    aria-label="Confirm Before Calling Numbers"
                    checked={Boolean(confirmBeforeCalling)}
                    onCheckedChange={(checked) => setConfirmBeforeCalling(Boolean(checked))}
                  />
                  <button type="button" className="admin-page__call-toggle-label"
                    aria-pressed={confirmBeforeCalling}
                    onClick={() => setConfirmBeforeCalling((enabled) => !enabled)}>
                    Confirm Before Calling Numbers
                  </button>
                  <strong>{confirmBeforeCalling ? "ON" : "OFF"}</strong>
                </div>
              </GameControls>
              {gameState.wonPatternIds.length > 0 && (
                <section className="admin-page__winners" aria-labelledby="winner-status-title">
                  <div className="admin-page__print-header">
                    <div className="admin-page__print-brand">
                      <img src={mempcoLogo} alt="Mempco Cooperative" />
                      <strong>MEMPCO</strong>
                      <small>Helping people help themselves</small>
                    </div>
                    <div className="admin-page__print-company">
                      <h3>Micro-Entrepreneur’s Multi-Purpose Cooperative</h3>
                      <p className="admin-page__print-event">Year End Party - BINGO Social</p>
                      <p>3D3E HC Mktg. Bldg., Veterans Avenue, Zamboanga City, Philippines 7000</p>
                      <div className="admin-page__print-registration">
                        <span>CDA Registration No. 9520-09004207</span>
                        <span>TIN 005-848-165 NV</span>
                      </div>
                      <div className="admin-page__print-contacts">
                        <span><Phone aria-hidden="true" /> (062) 991-7772</span>
                        <span><Globe aria-hidden="true" /> www.mempco.coop</span>
                        <span><Mail aria-hidden="true" /> mempco@mempco.coop</span>
                        <span><span className="admin-page__print-facebook" aria-hidden="true">f</span> mempco.ph</span>
                      </div>
                    </div>
                  </div>
                  <div className="admin-page__winners-heading">
                    <h2 id="winner-status-title" className="section-title">
                      <span className="admin-page__screen-winner-title">WINNERS ANNOUNCED</span>
                      <span className="admin-page__print-winner-title">BINGO Social Winners</span>
                    </h2>
                    {allPatternsUsed && (
                      <Button type="button" variant="outline" size="xs" className="admin-page__print-winners"
                        onClick={handlePrintWinners}>
                        Print
                      </Button>
                    )}
                  </div>
                  <ul className="admin-page__winner-list">
                    {gameState.wonPatternIds.map((patternId) => {
                      const pattern = findPatternById(patterns, patternId);
                      const patternName = pattern.name || "Unnamed Pattern";
                      const prize = pattern.prize ? ` (${pattern.prize})` : "";

                      return (
                        <li key={patternId}>
                          {patternName}{prize} - {gameState.winnerNames[patternId] || "Winner announced"}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}
            </div>
          </Card>
        </div>
      </main>

      {isPatternEditorOpen && (
        <PatternEditor
          onSave={(draft) => savePattern(draft)}
          onCancel={() => setIsPatternEditorOpen(false)}
        />
      )}

      <ConfirmModal
        isOpen={Boolean(pendingAction)}
        title={modalContent?.title ?? ""}
        message={modalContent?.message ?? ""}
        confirmLabel={modalContent?.confirmLabel}
        tone={modalContent?.tone}
        confirmControl={pendingAction?.type === "new-game" ? (
          <HoldButton
            data-confirm-focus
            className="admin-page__hold-confirm"
            variant="red"
            icon={RotateCcw}
            holdDuration={900}
            holdingLabel="Keep holding to start"
            completeLabel="Game started"
            onHoldComplete={handleConfirm}
          >
            Hold to start new game
          </HoldButton>
        ) : null}
        onConfirm={handleConfirm}
        onCancel={closeModal}
      >
        {actionError && <p className="confirm-modal__error" role="alert">{actionError}</p>}
        {pendingAction?.type === "new-game" && (
          <label className="confirm-modal__option">
            <Checkbox
              checked={resetPatternOnNewGame}
              onCheckedChange={setResetPatternOnNewGame}
            />
            Also clear the selected pattern (FREE space only)
          </label>
        )}
      </ConfirmModal>
    </div>
  );
}

export default AdminPage;
