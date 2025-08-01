import React, { useContext } from "react";
import { UserContext } from "../../../UserContext";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  BarChart3,
  Plug,
  MessageSquare,
  X,
} from "lucide-react";
import owlyLogo from "../../assets/owly-logo.png";
import owlyLogoSvg from "../../assets/logo.svg";
import "./Sidebar.css";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "User Management", href: "/users", icon: Users },
  { name: "Usage", href: "/usage", icon: BarChart3 },
  { name: "Integrations", href: "/integrations", icon: Plug },
  { name: "Chat with Owly", href: "/chat", icon: MessageSquare },
];

export default function Sidebar({ isOpen, onClose }) {
  const user = useContext(UserContext);
  
  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div className="owly-sidebar-backdrop lg:hidden" onClick={onClose} />
      )}

      {/* Sidebar (drawer en mobile, fijo en desktop) */}
      <div
        className={`owly-sidebar fixed z-50 top-0 left-0 h-full bg-white transition-transform duration-200 ease-in-out
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
          lg:static lg:translate-x-0 lg:block`}
        style={{ width: 260, maxWidth: 260 }}
      >
        {/* Botón X solo en mobile */}
        <button
          className="button-close-sidebar"
          onClick={onClose}
          aria-label="Cerrar sidebar"
          style={{
            background: "none",
            border: "none",
            fontSize: 28,
            color: "#888",
            zIndex: 200,
          }}
        >
          <X size={28} />
        </button>
        {/* Header */}
        <div className="owly-sidebar-header">
          <div className="owly-sidebar-logo-title">
            <img src={owlyLogo} alt="Owly Logo" className="owly-sidebar-logo" />
            <div>
              <h1 className="owly-sidebar-title">Owly Platform</h1>
              <p className="text-sm text-gray-500 no-margin">AI Management</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="owly-sidebar-nav">
          {navigation.map((item) => (
            <NavLink
              key={item.name}
              to={item.href}
              className={({ isActive }) =>
                "owly-sidebar-nav-link" + (isActive ? " active" : "")
              }
              onClick={() => {
                if (window.innerWidth < 1024) {
                  onClose();
                }
              }}
            >
              {item.name === "Chat with Owly" ? (
                <img
                  src={owlyLogoSvg}
                  alt="Owly Logo"
                  style={{ width: 20, height: 20 }}
                />
              ) : item.icon ? (
                <item.icon size={20} />
              ) : null}
              <span className="owly-sidebar-nav-link-text">{item.name}</span>
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className="owly-sidebar-footer">
          <div className="owly-sidebar-avatar">
            {user && user.username ? user.username.charAt(0) : "?"}
          </div>
          <div className="owly-sidebar-user-info">
            <p className="owly-sidebar-user-name">
              {user && user.username ? user.username : "Invitado"}
            </p>
            <p className="owly-sidebar-user-email">
              {user && user.email ? user.email : "Sin email"}
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
