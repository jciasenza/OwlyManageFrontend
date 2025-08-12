import React from "react";
import { Trash2 } from "lucide-react";
import "./ButtonDelete.css";

export default function ButtonDelete({
  onClick,
  ariaLabel = "Delete",
  disabled = false,
  className = "",
  children = "Delete",
  type = "button",
  style,
  withIcon = true,
  iconSize = 20,
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      aria-label={ariaLabel}
      disabled={disabled}
      className={`user-modal-btn user-modal-btn-danger user-level-modal-btn user-level-modal-btn-danger ${className}`.trim()}
      style={style}
    >
      {withIcon && <Trash2 size={iconSize} aria-hidden="true" />}
      {children}
    </button>
  );
}
