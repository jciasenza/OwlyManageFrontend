import React from "react";
import "../ButtonDelete/ButtonDelete.css";
import { Save } from "lucide-react";

export default function ButtonSave({
  onClick,
  ariaLabel = "Save",
  disabled = false,
  className = "",
  type = "button",
  style,
  isEdit = false,
  isLoading = false,
  withIcon = true,
  iconSize = 20,
}) {
  const label = isLoading ? "Saving..." : isEdit ? "Update" : "Save";
  return (
    <button
      type={type}
      onClick={onClick}
      aria-label={ariaLabel}
      disabled={disabled}
      className={(
        `user-modal-btn user-modal-btn-primary ` +
        `user-level-modal-btn user-level-modal-btn-primary ` +
        className
      ).trim()}
      style={style}
    >
      {withIcon && <Save size={iconSize} aria-hidden="true" />} {label}
    </button>
  );
}
