import { formatBingoNumber, getBingoLetter } from "../../utils/bingoUtils";
import "./RecentCalls.css";

// Shows the most recent calls, newest first.
function RecentCalls({ calledNumbers, limit = 10 }) {
  const recentNumbers = calledNumbers.slice(-limit).reverse();

  if (recentNumbers.length === 0) {
    return <p className="recent-calls__empty">No numbers called yet.</p>;
  }

  return (
    <ul className="recent-calls" aria-label="Recently called numbers, newest first">
      {recentNumbers.map((number, index) => (
        <li
          key={number}
          className={`recent-calls__item${index === 0 ? " is-latest" : ""}`}
          data-letter={getBingoLetter(number)}
        >
          {formatBingoNumber(number)}
        </li>
      ))}
    </ul>
  );
}

export default RecentCalls;
