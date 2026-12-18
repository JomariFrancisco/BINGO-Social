import { useRef, useState } from "react";
import ConfirmModal from "../ConfirmModal/ConfirmModal";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { normalizeGameState } from "../../utils/bingoUtils";
import "./GameBackup.css";

// JSON backups transfer the current browser game into the offline Windows app.
export default function GameBackup({ gameState, onRestore }) {
  const inputRef = useRef(null);
  const [pending, setPending] = useState(null);
  const [notice, setNotice] = useState("");

  const exportGame = () => {
    const backup = { format: "bingo-game-backup", version: 1, state: gameState };
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `bingo-game-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice("Game backup exported.");
  };

  const readBackup = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error("Backup is too large (maximum 2 MB).");
      const backup = JSON.parse(await file.text());
      if (backup.format !== "bingo-game-backup" || backup.version !== 1
        || !backup.state || !Array.isArray(backup.state.calledNumbers)
        || !Array.isArray(backup.state.customPatterns)) throw new Error("Select a BINGO game backup exported by this application.");
      setPending(normalizeGameState(backup.state));
      setNotice("");
    } catch (error) { setNotice(error.message || "This backup could not be read."); }
  };

  return (
    <Card className="card game-backup" role="region" aria-label="Game backups">
      <div>
        <h2 className="section-title">GAME BACKUP</h2>
        <p>Export your patterns and game progress to transfer them to the desktop app or another computer.</p>
      </div>
      <div className="game-backup__actions">
        <Button variant="outline" type="button" onClick={exportGame}>Export Game</Button>
        <Button variant="outline" type="button" onClick={() => inputRef.current?.click()}>Import Game</Button>
        <input hidden ref={inputRef} type="file" accept=".json,application/json" onChange={readBackup} aria-label="Choose game backup" />
      </div>
      {notice && <p role="status">{notice}</p>}
      <ConfirmModal isOpen={Boolean(pending)} title="Import this game?"
        message="This replaces the current patterns, called numbers, and winners with the backup. Export your current game first if you want to keep it."
        confirmLabel="Import Game" onCancel={() => setPending(null)}
        onConfirm={() => {
          const result = onRestore(pending);
          if (result?.error) setNotice(result.error);
          else { setNotice("Game imported successfully."); setPending(null); }
        }}>
        {notice && <p role="alert">{notice}</p>}
      </ConfirmModal>
    </Card>
  );
}
