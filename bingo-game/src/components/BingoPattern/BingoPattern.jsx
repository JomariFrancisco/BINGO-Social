import { BINGO_LETTERS } from "../../data/bingoNumbers";
import { DEFAULT_PATTERN_ID } from "../../data/bingoPatterns";
import { getPatternLabel } from "../../utils/patternManagement";
import "./BingoPattern.css";

const FREE_CELL_INDEX = 12; // centre of the 5 x 5 grid
const PATTERN_RED = "#e30613";

// size: "large" (display screen), "medium" (admin preview), "mini" (selector card)
function BingoPattern({ pattern, size = "large" }) {
  const showLabels = size !== "mini";

  return (
    <div
      className={`bingo-pattern bingo-pattern--${size}`}
      role="img"
      aria-label={pattern.id === DEFAULT_PATTERN_ID ? "No pattern selected. FREE space only." : (getPatternLabel(pattern) || "BINGO pattern")}
    >
      {showLabels && (
        <div className="bingo-pattern__letters" aria-hidden="true">
          {BINGO_LETTERS.map((letter) => (
            <span key={letter} className="bingo-pattern__letter" data-letter={letter}>
              {letter}
            </span>
          ))}
        </div>
      )}

      <div className="bingo-pattern__grid" aria-hidden="true">
        {pattern.cells.map((isFilled, index) => {
          const isFree = index === FREE_CELL_INDEX;
          const className = [
            "bingo-pattern__cell",
            isFilled && "is-filled",
            isFree && "is-free",
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <span
              key={index}
              className={className}
              style={isFilled && !isFree
                ? { "--pattern-mark-color": PATTERN_RED }
                : undefined}
            >
              {isFree && showLabels && (
                <>
                  <svg className="bingo-pattern__free-star" viewBox="0 0 100 100" aria-hidden="true">
                    <path d="M50 3 61.5 35.5 96 36.5 68.5 57.5 78.5 91 50 71.5 21.5 91 31.5 57.5 4 36.5 38.5 35.5Z" />
                  </svg>
                  <span className="bingo-pattern__free-label">FREE</span>
                </>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export default BingoPattern;
