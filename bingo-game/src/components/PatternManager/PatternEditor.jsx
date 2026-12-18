import { useState } from "react";
import { X } from "lucide-react";
import { BINGO_LETTERS } from "../../data/bingoNumbers";
import { CELL_ERROR } from "../../utils/patternManagement";
import logo from "../../assets/mempco-logo.png";
import ConfirmModal from "../ConfirmModal/ConfirmModal";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import "./PatternManager.css";

const FREE_CELL_INDEX = 12;

export default function PatternEditor({ pattern, onSave, onCancel }) {
  const [name, setName] = useState(pattern?.name || "");
  const [prize, setPrize] = useState(pattern?.prize || "");
  const [cells, setCells] = useState(() => {
    const initialCells = pattern ? [...pattern.cells] : Array(25).fill(false);
    initialCells[FREE_CELL_INDEX] = true;
    return initialCells;
  });
  const [error, setError] = useState("");
  const [cellHistory, setCellHistory] = useState([]);
  const draft = { id: pattern?.id || "custom-preview", name, prize, cells };

  const undoLastCellAction = () => {
    if (cellHistory.length === 0) return;
    const previousCells = cellHistory[cellHistory.length - 1];
    setCells(previousCells);
    setCellHistory((history) => history.slice(0, -1));
  };

  const save = () => {
    if (!cells.some(Boolean)) {
      setError(CELL_ERROR);
      return;
    }
    try {
      const result = onSave(draft, pattern?.id);
      if (result?.error) setError(result.error);
      else onCancel();
    } catch {
      setError("The pattern could not be saved. Please try again; your design is still here.");
    }
  };

  return (
    <ConfirmModal
      isOpen
      className="pattern-editor"
      showActions={false}
      title={pattern ? "Edit Pattern" : "Add New Pattern"}
      message={pattern?.type === "default"
        ? "Your edits are saved separately. Restore Original returns this default pattern to its original layout, name and prize."
        : "Tap cells to create a pattern. Name and prize are optional; the center remains the FREE space."}
      confirmLabel="Save Pattern"
      cancelLabel="Cancel"
      onConfirm={save}
      onCancel={onCancel}
    >
      <button type="button" className="pattern-editor__close" aria-label="Cancel pattern editing"
        onClick={onCancel}>
        <X aria-hidden="true" />
      </button>
      <div className="pattern-editor__fields">
        <label className="confirm-modal__field">
          Pattern Name (optional)
          <Input data-initial-focus value={name} onChange={(event) => setName(event.target.value)}
            maxLength={100} placeholder="e.g. Diamond" />
        </label>
        <label className="confirm-modal__field">
          Prize (optional)
          <Input value={prize} onChange={(event) => setPrize(event.target.value)}
            maxLength={100} placeholder="e.g. Gift Pack" />
        </label>
      </div>
      <div className="pattern-editor__workspace">
          <div className="pattern-editor__letters" aria-hidden="true">
            {BINGO_LETTERS.map((letter) => <span key={letter} data-letter={letter}>{letter}</span>)}
          </div>
          <div className="pattern-editor__grid" role="group" aria-label="Pattern cells">
            {cells.map((selected, index) => (
              <Button
                key={index}
                type="button"
                variant="outline"
                size="icon"
                className={`pattern-editor__cell${selected || index === FREE_CELL_INDEX ? " is-selected" : ""}`}
                disabled={index === FREE_CELL_INDEX}
                aria-pressed={selected || index === FREE_CELL_INDEX}
                aria-label={`${BINGO_LETTERS[index % 5]} row ${Math.floor(index / 5) + 1}${index === 12 ? " (FREE)" : ""}`}
                onClick={() => {
                  setCellHistory((history) => [...history, cells]);
                  setCells((current) => current.map((cell, cellIndex) => cellIndex === index ? !cell : cell));
                  setError("");
                }}
              >
                {index === FREE_CELL_INDEX ? "FREE" : selected ? <img className="pattern-editor__selected-logo" src={logo} alt="" draggable={false} /> : ""}
              </Button>
            ))}
          </div>
          <div className="pattern-editor__tools">
            <Button type="button" variant="outline" disabled={cellHistory.length === 0}
              onClick={undoLastCellAction}>Undo</Button>
            <Button type="button" variant="outline" onClick={() => {
              setCellHistory((history) => [...history, cells]);
              const clearedCells = Array(25).fill(false);
              clearedCells[FREE_CELL_INDEX] = true;
              setCells(clearedCells);
            }}>Clear Pattern</Button>
            <Button type="button" variant="outline" onClick={() => {
              setCellHistory((history) => [...history, cells]);
              setCells(Array(25).fill(true));
              setError("");
            }}>Select All</Button>
          </div>
          <div className="pattern-editor__count-row">
            <p className="pattern-editor__count">{cells.filter(Boolean).length} of 25 cells selected</p>
            <div className="pattern-editor__inline-actions">
              <Button data-confirm-focus type="button" variant="default" className="confirm-modal__button"
                onClick={save}>
                Save Pattern
              </Button>
            </div>
          </div>
      </div>
      {error && <p className="pattern-manager__error" role="alert">{error}</p>}
    </ConfirmModal>
  );
}
