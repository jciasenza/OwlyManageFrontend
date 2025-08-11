import React, { useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import "./Combobox.css";
import PropTypes from "prop-types";

// Definición de PropTypes para evitar warning
Combobox.propTypes = {
  id: PropTypes.string,
  value: PropTypes.any.isRequired,
  options: PropTypes.arrayOf(
    PropTypes.shape({
      value: PropTypes.any.isRequired,
      label: PropTypes.string.isRequired,
      disabled: PropTypes.bool,
    })
  ).isRequired,
  onChange: PropTypes.func.isRequired,
  label: PropTypes.string,
  className: PropTypes.string,
  style: PropTypes.object,
  buttonClass: PropTypes.string,
};

export default function Combobox({
  id,
  value,
  options,
  onChange,
  label = "",
  className = "",
  style = {},
  buttonClass = "",
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef();

  // Cierra el menú si se hace click fuera
  React.useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    if (open) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  const selected = options.find((opt) => opt.value === value);

  // ID para la lista desplegable
  const listId = id ? `${id}-listbox` : "combobox-listbox";

  return (
    <div className={"combobox-root " + className} style={style} ref={ref}>
      <button
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={label}
        aria-controls={listId}
        className={"combobox-btn " + buttonClass}
        onClick={() => setOpen((v) => !v)}
      >
        <span style={{ pointerEvents: "none" }}>
          {selected ? selected.label : label}
        </span>
        <ChevronDown className="combobox-chevron" size={18} />
      </button>
      {open && (
        <ul className="combobox-list" role="listbox">
          {options.map((opt) => (
            <li
              key={opt.value}
              role="option"
              aria-disabled={!!opt.disabled}
              aria-selected={opt.value === value}
              className={
                "combobox-option" +
                (opt.value === value ? " combobox-option-active" : "")
                + (opt.disabled ? " combobox-option-disabled" : "")
              }
              tabIndex={0}
              onClick={() => {
                if (opt.disabled) return;
                setOpen(false);
                if (opt.value !== value) onChange(opt.value);
              }}
            >
              {opt.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
