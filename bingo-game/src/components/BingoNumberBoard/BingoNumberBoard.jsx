import { useMemo } from "react";
import { bingoColumns } from "../../data/bingoNumbers";
import NumberButton from "../NumberButton/NumberButton";
import "./BingoNumberBoard.css";

// Shows all 75 numbers under B I N G O.
// variant "display" is read-only; variant "admin" makes each number clickable.
function BingoNumberBoard({ calledNumbers, lastCalledNumber, onNumberClick, canCallNumbers = true, variant = "display" }) {
  const calledSet = useMemo(() => new Set(calledNumbers), [calledNumbers]);

  return (
    <div className={`number-board number-board--${variant}`}>
      {bingoColumns.map((column) => (
        <section
          key={column.letter}
          className="number-board__column"
          data-letter={column.letter}
          aria-label={`${column.letter} numbers ${column.min} to ${column.max}`}
        >
          <h3 className="number-board__header">
            <span>{column.letter}</span>
            {variant === "display" && (
              <span className="number-board__range">{column.min}–{column.max}</span>
            )}
          </h3>
          <ul className="number-board__list">
            {column.numbers.map((number) => (
              <li key={number} className="number-board__item">
                <NumberButton
                  number={number}
                  variant={variant}
                  isCalled={calledSet.has(number)}
                  isLatest={number === lastCalledNumber}
                  canCall={canCallNumbers}
                  onClick={onNumberClick}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export default BingoNumberBoard;
