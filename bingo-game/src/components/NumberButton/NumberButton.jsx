import { formatBingoNumber, getBingoLetter } from "../../utils/bingoUtils";
import { Button } from "../ui/button";
import "./NumberButton.css";

// variant "admin"   => clickable button showing e.g. "B5"
// variant "display" => read-only cell showing e.g. "5" (its column already shows the letter)
function NumberButton({ number, isCalled = false, isLatest = false, canCall = true, onClick, variant = "display" }) {
  const label = formatBingoNumber(number);
  const className = [
    "number-button",
    `number-button--${variant}`,
    isCalled && "is-called",
    isLatest && "is-latest",
    !canCall && "is-call-unavailable",
  ]
    .filter(Boolean)
    .join(" ");

  if (variant === "admin") {
    return (
      <Button
        type="button"
        variant="outline"
        size="default"
        className={className}
        data-letter={getBingoLetter(number)}
        disabled={isCalled || !canCall}
        onClick={() => onClick?.(number)}
        aria-label={isCalled
          ? `${label} already called`
          : canCall ? `Call ${label}` : `Select a pattern before calling ${label}`}
      >
        {label}
      </Button>
    );
  }

  return (
    <span
      className={className}
      data-letter={getBingoLetter(number)}
      aria-label={`${label} ${isCalled ? "called" : "not called"}`}
    >
      {number}
    </span>
  );
}

export default NumberButton;
