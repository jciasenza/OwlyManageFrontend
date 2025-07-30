import React, { useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import "./Combobox.css";

export default function Combobox({ value, options, onChange, className = "", label = "", style = {}, buttonClass = "" }) {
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

  return (
    <div className={"combobox-root " + className} style={style} ref={ref}>
      <button
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={label}
        className={"combobox-btn " + buttonClass}
        onClick={() => setOpen((v) => !v)}
      >
        <span style={{ pointerEvents: "none" }}>{selected ? selected.label : label}</span>
        <ChevronDown className="combobox-chevron" size={18} />
      </button>
      {open && (
        <ul className="combobox-list" role="listbox">
          {options.map((opt) => (
            <li
              key={opt.value}
              role="option"
              aria-selected={opt.value === value}
              className={
                "combobox-option" + (opt.value === value ? " combobox-option-active" : "")
              }
              tabIndex={0}
              onClick={() => {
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
