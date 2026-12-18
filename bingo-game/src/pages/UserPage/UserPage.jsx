import { useCallback, useEffect } from "react";
import BingoNumberBoard from "../../components/BingoNumberBoard/BingoNumberBoard.jsx";
import BingoPattern from "../../components/BingoPattern/BingoPattern.jsx";
import LastCalledNumber from "../../components/LastCalledNumber/LastCalledNumber.jsx";
import WinnerConfetti from "../../components/WinnerConfetti/WinnerConfetti.jsx";
import { TOTAL_NUMBERS } from "../../data/bingoNumbers";
import { DEFAULT_PATTERN_ID } from "../../data/bingoPatterns";
import { findPatternById } from "../../utils/patternManagement";
import logo from "../../assets/mempco-logo.png";
import useBingoGame from "../../hooks/useBingoGame";
import useConfettiSound from "../../hooks/useConfettiSound";
import "./UserPage.css";

// Display screen for the projector / TV. It only shows what the admin controls.
function UserPage() {
  const { gameState, patterns } = useBingoGame();
  const winnerAnnouncement = gameState.winnerAnnouncement;
  const displayedPatternId = gameState.selectedPattern === DEFAULT_PATTERN_ID
    ? winnerAnnouncement?.patternId ?? gameState.selectedPattern
    : gameState.selectedPattern;
  const pattern = findPatternById(patterns, displayedPatternId);
  const announcedPattern = winnerAnnouncement
    ? findPatternById(patterns, winnerAnnouncement.patternId)
    : null;
  const confettiSound = useConfettiSound();

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      document.documentElement.requestFullscreen?.()?.catch(() => {});
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const isPlainF = event.key.toLowerCase() === "f" && !event.ctrlKey && !event.metaKey && !event.altKey;
      if (isPlainF) toggleFullscreen();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [toggleFullscreen]);

  return (
    <div className="user-page">
      <header className="user-page__header">
        <div className="user-page__brand">
          <img
            className="user-page__logo"
            src={logo}
            alt="Micro-Entrepreneurs Multi-Purpose Cooperative logo"
          />
          <div className="user-page__brand-text">
            <p className="user-page__org">Micro-Entrepreneurs Multi-Purpose Cooperative</p>
            <h1 className="user-page__title">BINGO SOCIAL</h1>
          </div>
        </div>
      </header>

      <main className="user-page__main">
        <section className="card user-page__pattern" aria-labelledby="current-pattern-title">
          <h2 id="current-pattern-title" className="section-title user-page__section-title">
            {pattern.id === DEFAULT_PATTERN_ID
              ? "FREE SPACE ONLY"
              : pattern.name || "Current Pattern"}
          </h2>
          <div className="user-page__pattern-grid">
            <BingoPattern pattern={pattern} size="large" />
          </div>
          {pattern.id !== DEFAULT_PATTERN_ID && pattern.prize ? (
            <p className="user-page__pattern-prize">{pattern.prize}</p>
          ) : (
            <p className="user-page__pattern-prize user-page__pattern-prize--placeholder" aria-hidden="true">
              &nbsp;
            </p>
          )}
        </section>

        <div className="user-page__right">
          <LastCalledNumber number={gameState.lastCalledNumber} variant="display" />

          <section className="card user-page__board" aria-labelledby="called-numbers-title">
            <div className="user-page__board-header">
              <h2 id="called-numbers-title" className="section-title user-page__section-title">
                CALLED NUMBERS
              </h2>
              <p className="user-page__count">
                {gameState.calledNumbers.length} of {TOTAL_NUMBERS} called
              </p>
            </div>
            <div className="user-page__board-body">
              <BingoNumberBoard
                calledNumbers={gameState.calledNumbers}
                lastCalledNumber={gameState.lastCalledNumber}
                variant="display"
              />
            </div>
          </section>
        </div>
      </main>

      {winnerAnnouncement && (
        <section className="winner-announcement" aria-live="assertive" aria-label="Winner announced">
          <WinnerConfetti
            key={winnerAnnouncement.patternId}
            onBurst={confettiSound.pop}
            onStop={confettiSound.stop}
          />
          <div className="winner-announcement__balloons" aria-hidden="true">
            <span className="winner-announcement__balloon" />
            <span className="winner-announcement__balloon" />
            <span className="winner-announcement__balloon" />
            <span className="winner-announcement__balloon" />
            <span className="winner-announcement__balloon" />
            <span className="winner-announcement__balloon" />
            <span className="winner-announcement__balloon" />
            <span className="winner-announcement__balloon" />
            <span className="winner-announcement__balloon" />
            <span className="winner-announcement__balloon" />
            <span className="winner-announcement__balloon" />
            <span className="winner-announcement__balloon" />
            <span className="winner-announcement__balloon" />
          </div>
          <div className="winner-announcement__hearts" aria-hidden="true">
            <span className="winner-announcement__heart">♥</span>
            <span className="winner-announcement__heart">♥</span>
            <span className="winner-announcement__heart">♥</span>
            <span className="winner-announcement__heart">♥</span>
            <span className="winner-announcement__heart">♥</span>
            <span className="winner-announcement__heart">♥</span>
            <span className="winner-announcement__heart">♥</span>
            <span className="winner-announcement__heart">♥</span>
            <span className="winner-announcement__heart">♥</span>
            <span className="winner-announcement__heart">♥</span>
            <span className="winner-announcement__heart">♥</span>
            <span className="winner-announcement__heart">♥</span>
          </div>
          <div className="winner-announcement__content">
            <p className="winner-announcement__label">CONGRATULATIONS!</p>
            <h2 className="winner-announcement__name">{winnerAnnouncement.winnerName}</h2>
            <p className="winner-announcement__message">
              {announcedPattern?.prize ? `You won a ${announcedPattern.prize}!` : "You are a winner!"}
            </p>
          </div>
        </section>
      )}
    </div>
  );
}

export default UserPage;
