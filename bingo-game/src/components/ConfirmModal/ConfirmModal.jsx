import { useEffect, useRef } from "react";
import { Button } from "../ui/button";
import "./ConfirmModal.css";

const FOCUSABLE = 'button, input, [href], select, textarea, [tabindex]:not([tabindex="-1"])';

// tone "danger" styles the confirm button in red. `children` can hold extra options.
function ConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel = "CONFIRM",
  cancelLabel = "CANCEL",
  tone = "default",
  confirmDisabled = false,
  confirmControl,
  showActions = true,
  className = "",
  onConfirm,
  onCancel,
  children,
}) {
  const dialogRef = useRef(null);
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  useEffect(() => {
    if (!isOpen) return undefined;

    const previouslyFocused = document.activeElement;
    const initialFocus = dialogRef.current?.querySelector("[data-initial-focus], [data-confirm-focus]");
    (initialFocus || dialogRef.current?.querySelector(FOCUSABLE))?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onCancelRef.current();
        return;
      }
      // Keep keyboard focus inside the dialog.
      if (event.key === "Tab" && dialogRef.current) {
        const items = [...dialogRef.current.querySelectorAll(FOCUSABLE)].filter(
          (element) => !element.disabled
        );
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="confirm-modal__backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        className={`confirm-modal ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        aria-describedby="confirm-modal-message"
      >
        <h2 id="confirm-modal-title" className="confirm-modal__title">
          {title}
        </h2>
        <p id="confirm-modal-message" className="confirm-modal__message">
          {message}
        </p>
        {children}
        {showActions && (
          <div className="confirm-modal__actions">
            <Button type="button" variant="outline" className="confirm-modal__button" onClick={onCancel}>
              {cancelLabel}
            </Button>
            {confirmControl || (
              <Button
                data-confirm-focus
                type="button"
                variant={tone === "danger" ? "destructive" : "default"}
                className="confirm-modal__button"
                onClick={onConfirm}
                disabled={confirmDisabled}
              >
                {confirmLabel}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default ConfirmModal;
