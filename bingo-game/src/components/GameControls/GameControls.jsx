import { Button } from "../ui/button";
import "./GameControls.css";

// Sticky Kokonut/shadcn action bar for the admin page.
function GameControls({ canUndo, hasNumbers, canSetFreeOnly, onUndo, onReset, onNewGame, onFreeOnly, children }) {
  return (
    <div className="game-controls">
      <div className="game-controls__inner">
        <div className="game-controls__buttons">
          <Button type="button" variant="outline" disabled={!canUndo}
            className="game-controls__undo" onClick={onUndo}>
            UNDO LAST CALL
          </Button>
          <Button
            type="button"
            variant="outline"
            className="game-controls__reset"
            onClick={onReset}
            disabled={!hasNumbers}
          >
            RESET NUMBERS
          </Button>
          <Button
            type="button"
            variant="outline"
            className="game-controls__free-only"
            onClick={onFreeOnly}
            disabled={!canSetFreeOnly}
          >
            FREE SPACE ONLY
          </Button>
          <Button type="button" variant="outline" className="game-controls__new-game"
            onClick={onNewGame}>
            NEW GAME
          </Button>
        </div>
        <div className="game-controls__settings">{children}</div>
      </div>
    </div>
  );
}

export default GameControls;
