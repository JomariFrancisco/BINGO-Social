import { useState } from "react";
import { getAdminPatternLabel } from "../../utils/patternManagement";
import BingoPattern from "../BingoPattern/BingoPattern";
import ConfirmModal from "../ConfirmModal/ConfirmModal";
import PatternEditor from "./PatternEditor";
import "./PatternManager.css";

export default function PatternManager({ patterns, onSave, onDelete }) {
  const [editor, setEditor] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const confirm = () => {
    const result = onDelete(confirmation.pattern.id);
    if (result.error) setError(result.error);
    else {
      setNotice("Custom pattern deleted.");
      setConfirmation(null);
    }
  };
  const closeConfirmation = () => { setConfirmation(null); setError(""); };

  return (
    <section className="card admin-page__card pattern-manager" aria-labelledby="pattern-management-title" id="pattern-management">
      <div className="pattern-manager__heading">
        <h2 id="pattern-management-title" className="section-title">PATTERN MANAGEMENT</h2>
        <button type="button" className="btn btn--primary" onClick={() => {
          setNotice("");
          setEditor({ pattern: null });
        }}>+ Add New Pattern</button>
      </div>
      <p className="pattern-manager__help">Manage designs, optional names and prizes. Select a pattern for play in SELECT BINGO PATTERN above.</p>
      <p className="pattern-manager__notice" role="status">{notice}</p>
      <div className="pattern-manager__group">
          <h3>Custom Patterns</h3>
          <div className="pattern-manager__cards">
            {patterns.filter((pattern) => pattern.type === "custom").map((pattern) => (
              <article className="pattern-manager__card" key={pattern.id} data-pattern-id={pattern.id}>
                <div className="pattern-manager__card-preview">
                  <BingoPattern pattern={pattern} size="mini" />
                </div>
                <div className="pattern-manager__details">
                  <h4>{pattern.name || "Unnamed Pattern"}</h4>
                  {pattern.prize && <p>Prize: {pattern.prize}</p>}
                  <span className="pattern-manager__badge">Custom</span>
                  <div className="pattern-manager__actions">
                    <button type="button" className="btn btn--secondary" onClick={() => {
                      setNotice("");
                      setEditor({ pattern });
                    }}>Edit</button>
                    <button type="button" className="btn btn--danger-outline" onClick={() => {
                      setError("");
                      setConfirmation({ type: "delete", pattern });
                    }}>Delete</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          {!patterns.some((pattern) => pattern.type === "custom") && (
            <p className="pattern-manager__help">No custom patterns yet. Choose Add New Pattern to create one.</p>
          )}
      </div>
      {editor && (
        <PatternEditor
          pattern={editor.pattern}
          onSave={(draft, id) => {
            const result = onSave(draft, id);
            if (!result.error) setNotice("Pattern saved. It is available in SELECT BINGO PATTERN.");
            return result;
          }}
          onCancel={() => setEditor(null)}
        />
      )}
      <ConfirmModal
        isOpen={Boolean(confirmation)}
        title="Delete Pattern?"
        message={`Are you sure you want to delete this BINGO pattern? ${confirmation ? getAdminPatternLabel(confirmation.pattern) : ""}. If it is selected or has a winner, its selection and winner record will also be cleared.`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        tone="danger"
        onConfirm={confirm}
        onCancel={closeConfirmation}
      >
        {error && <p className="pattern-manager__error" role="alert">{error}</p>}
      </ConfirmModal>
    </section>
  );
}
