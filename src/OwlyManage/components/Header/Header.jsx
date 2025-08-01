import React, { useContext } from "react";
import { Menu, Bell, Settings } from "lucide-react";
import "./Header.css";
import { UserContext } from "../../../UserContext";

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
        <button className="bell">
          <Bell size={20} style={{ color: "var(--muted-foreground)" }} />
          <span
            className="absolute top-1 right-1 w-2 h-2 rounded-full"
            style={{ backgroundColor: "var(--destructive)" }}
          ></span>
        </button>

        <button className="settings">
          <Settings size={20} style={{ color: "var(--muted-foreground)" }} />
        </button>

        <div className="w-8 h-8 rounded-full flex items-center justify-center">
          <span className="user-avatar">
            {user && user.username ? user.username.charAt(0) : "?"}
          </span>
        </div>
      </div>
    </header>
  );
}
