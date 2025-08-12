import React from "react";
import "../ButtonDelete/ButtonDelete.css";

export default function ButtonCancel({
  onClick,
  ariaLabel = "Cancel",
  disabled = false,
  className = "",
  children = "Cancel",
  type = "button",
  style,
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      aria-label={ariaLabel}
      disabled={disabled}
      className={(
        `user-modal-btn user-modal-btn-secondary ` +
        `user-level-modal-btn user-level-modal-btn-secondary ` +
        className
      ).trim()}
      style={style}
    >
      {children}
    </button>
  );
}
