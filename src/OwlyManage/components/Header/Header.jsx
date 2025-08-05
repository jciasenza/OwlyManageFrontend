import React, { useContext } from "react";
import { Menu } from "lucide-react";
import "./Header.css";
import { UserContext } from "../../../UserContext";
import { NavLink } from "react-router-dom";

export default function Header({ onMenuClick, sidebarOpen }) {
  const user = useContext(UserContext);
  return (
    <header className="owly-header">
      {/* Left side */}
      <div className="owly-header-left">
        {/* Botón hamburguesa solo en mobile (sidebar oculto) */}
        <button
          className="owly-header-menu-btn lg:hidden"
          onClick={onMenuClick}
          aria-label={sidebarOpen ? "Cerrar menú" : "Abrir menú"}
          style={{
            background: "none",
            border: "none",
            padding: 4,
            borderRadius: 6,
            cursor: "pointer",
            marginRight: 12,
          }}
        >
          {sidebarOpen ? (
            <svg width="22" height="22" viewBox="0 0 24 24">
              <path fill="currentColor" d="M18 6L6 18M6 6l12 12" />
            </svg>
          ) : (
            <Menu size={22} />
          )}
        </button>
        <div>
          <h2 className="owly-header-title">Owly Admin Panel</h2>
          <p className="owly-header-desc">
            Manage your educational AI assistant
          </p>
        </div>
      </div>

      {/* Right side */}
      <div className="flex items-center space-x-4">
        <NavLink to="/app/profile" className="w-8 h-8 rounded-full flex items-center justify-center" style={{ textDecoration: 'none' }}>
          <span className="user-avatar">
            {user && user.username ? user.username.charAt(0) : "?"}
          </span>
        </NavLink>
      </div>
    </header>
  );
}
