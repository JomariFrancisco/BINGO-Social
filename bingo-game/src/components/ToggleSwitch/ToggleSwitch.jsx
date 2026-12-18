import "./ToggleSwitch.css";

function ToggleSwitch({ label, checked, onChange }) {
  return (
    <label className="toggle-switch">
      <input
        type="checkbox"
        role="switch"
        className="toggle-switch__input"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="toggle-switch__track" aria-hidden="true">
        <span className="toggle-switch__thumb" />
      </span>
      <span className="toggle-switch__label">{label}</span>
      <span className="toggle-switch__state">{checked ? "ON" : "OFF"}</span>
    </label>
  );
}

export default ToggleSwitch;
