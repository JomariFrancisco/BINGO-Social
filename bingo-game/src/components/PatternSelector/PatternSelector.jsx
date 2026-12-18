import { useEffect, useState } from "react";
import BingoPattern from "../BingoPattern/BingoPattern";
import { getAdminPatternLabel } from "../../utils/patternManagement";
import { Button } from "../ui/button";
import { ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import "./PatternSelector.css";

const PATTERNS_PER_PAGE = 6;

function PatternSelector({ patterns, selectedPatternId, wonPatternIds, onSelect, onCreate, onDelete }) {
  const customPatterns = patterns.filter((pattern) => pattern.type === "custom");
  const [page, setPage] = useState(0);
  const pageCount = Math.ceil(customPatterns.length / PATTERNS_PER_PAGE);
  const currentPage = Math.min(page, Math.max(0, pageCount - 1));

  useEffect(() => {
    if (page !== currentPage) setPage(currentPage);
  }, [currentPage, page]);

  const visiblePatterns = customPatterns.slice(
    currentPage * PATTERNS_PER_PAGE,
    (currentPage + 1) * PATTERNS_PER_PAGE
  );

  return (
    <div className="pattern-selector" role="group" aria-label="Available BINGO patterns">
      <div className="pattern-selector__heading">
        <div className="pattern-selector__title-group">
          <h2 id="pattern-selection-title" className="section-title admin-page__card-title">
            SELECT BINGO PATTERN
          </h2>
          <Button type="button" variant="ghost" size="icon" className="pattern-selector__add" onClick={onCreate}
            aria-label="Add or create pattern" title="Add or create pattern">
            <Plus aria-hidden="true" className="size-6" strokeWidth={2.5} />
          </Button>
        </div>
      </div>
      <div className="pattern-selector__group-heading">
        <h3 className="pattern-selector__group-title">Custom Patterns</h3>
        {customPatterns.length > PATTERNS_PER_PAGE && (
          <div className="pattern-selector__pagination" aria-label="Custom pattern pages">
            {currentPage > 0 && (
              <Button type="button" variant="ghost" size="icon" className="pattern-selector__page"
                aria-label="Show previous custom patterns" title="Previous patterns"
                onClick={() => setPage(currentPage - 1)}>
                <ChevronLeft aria-hidden="true" className="size-6" strokeWidth={2.5} />
              </Button>
            )}
            {currentPage < pageCount - 1 && (
              <Button type="button" variant="ghost" size="icon" className="pattern-selector__page"
                aria-label="Show more custom patterns" title="More patterns"
                onClick={() => setPage(currentPage + 1)}>
                <ChevronRight aria-hidden="true" className="size-6" strokeWidth={2.5} />
              </Button>
            )}
          </div>
        )}
      </div>
      {customPatterns.length === 0 && (
        <p className="pattern-selector__empty">Use + to create a custom pattern.</p>
      )}
      {visiblePatterns.map((pattern) => {
        const isSelected = pattern.id === selectedPatternId;
        const hasWinner = wonPatternIds.includes(pattern.id);

        return (
          <div className="pattern-selector__item" key={pattern.id} data-pattern-id={pattern.id}>
            <Button
              type="button"
              variant="outline"
              size="default"
              className={`pattern-selector__option${isSelected ? " is-selected" : ""}${hasWinner ? " has-winner" : ""}`}
              aria-pressed={isSelected}
              aria-label={`${getAdminPatternLabel(pattern)}${isSelected ? ": active pattern" : ""}${hasWinner ? ": winner announced" : ""}`}
              disabled={hasWinner}
              onClick={() => onSelect(pattern.id)}
            >
              <span className="pattern-selector__preview"><BingoPattern pattern={pattern} size="mini" /></span>
              <span className="pattern-selector__details">
                <span className="pattern-selector__detail">
                  <span className="pattern-selector__detail-label">Pattern Name</span>
                  <span className="pattern-selector__name">{pattern.name || "Unnamed Pattern"}</span>
                </span>
                <span className="pattern-selector__detail">
                  <span className="pattern-selector__detail-label">Prize</span>
                  <span className="pattern-selector__prize">{pattern.prize || "—"}</span>
                </span>
              </span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="pattern-selector__delete"
              aria-label={`Delete ${getAdminPatternLabel(pattern)}`}
              title="Delete pattern"
              onClick={() => onDelete(pattern.id)}
            >
              <X aria-hidden="true" className="size-4" strokeWidth={2.5} />
            </Button>
          </div>
        );
      })}
    </div>
  );
}

export default PatternSelector;
