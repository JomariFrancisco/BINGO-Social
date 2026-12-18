import { getBingoLetter } from "../../utils/bingoUtils";
import { Card } from "../ui/card";
import "./LastCalledNumber.css";

// variant "display" is the very large version for the projector; "admin" is compact.
function LastCalledNumber({ number, variant = "display" }) {
  const hasNumber = number !== null && number !== undefined;
  const letter = hasNumber ? getBingoLetter(number) : "";
  const title = variant === "display" ? "LAST NUMBER CALLED" : "LAST CALLED NUMBER";

  return (
    <Card
      className={`last-called last-called--${variant}${hasNumber ? " has-number" : ""}`}
      data-letter={letter || undefined}
      aria-live="polite"
    >
      <h2 className="last-called__title">{title}</h2>

      {hasNumber ? (
        // Changing the key restarts the short "pop" animation on every new call.
        <div key={number} className="last-called__value" aria-label={`${letter} ${number}`}>
          <span className="last-called__letter">{letter}</span>
          <span className="last-called__number">{number}</span>
        </div>
      ) : (
        <p className="last-called__empty">
          {variant === "display" ? "Waiting for the first number" : "No numbers called yet"}
        </p>
      )}

      {hasNumber && variant === "display" && (
        <svg className="last-called__border" aria-hidden="true" focusable="false">
          <rect className="last-called__border-base" x="0.5" y="0.5" width="calc(100% - 1px)" height="calc(100% - 1px)" rx="12" pathLength="1000" />
          <rect className="last-called__border-flow" x="0.5" y="0.5" width="calc(100% - 1px)" height="calc(100% - 1px)" rx="12" pathLength="1000" />
        </svg>
      )}
    </Card>
  );
}

export default LastCalledNumber;
