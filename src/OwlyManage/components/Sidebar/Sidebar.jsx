import React, { useContext } from "react";
import { UserContext } from "../../../UserContext";
import { NavLink, useNavigate } from "react-router-dom";
import owlyLogo from "../../assets/owly-logo.png";
import owlyLogoSvg from "../../assets/logo.svg";
import "./Sidebar.css";
import navigation from "../../navigation";
import { logoutUser } from '../../../Authn/Authenticator';
import ButtonClose from "../ButtonClose/ButtonClose";
import { useTranslation } from "react-i18next";

export default function Sidebar({ isOpen, onClose }) {
  const user = useContext(UserContext);
  const navigate = useNavigate();
  const { t } = useTranslation('sidebar');

  // Puedes ajustar esto según tu implementación real de UserContext
  async function handleLogout() {
    // Clear storages
    try {
      if (typeof window !== "undefined") {
        if (window.localStorage) {
          localStorage.clear();
        }
        if (window.sessionStorage) {
          sessionStorage.clear();
        }
        // Clear all cookies for current path
        if (document && document.cookie) {
          const cookies = document.cookie.split(";");
          for (const c of cookies) {
            const eqPos = c.indexOf("=");
            const name = eqPos > -1 ? c.substr(0, eqPos).trim() : c.trim();
            // Expire cookie for common paths
            document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
            document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=${window.location.pathname}`;
          }
        }
      }
    } catch (e) {
      // no-op, proceed with logout
      console.warn("Storage/cookie clear failed", e);
    }
    const setUser = user && user.setUser ? user.setUser : null;
    const token = user && (user.access || user.token || (user.tokens && user.tokens.access))
      ? (user.access || user.token || (user.tokens && user.tokens.access))
      : undefined;
    await logoutUser({ setUser, token });
    navigate("/");
  }

  // Ítems permitidos para estudiantes
  const studentAllowed = ["Dashboard", "My Profile", "Chat with Owly", "Logout"];
  let filteredNavigation = navigation;
  if (user && user.is_staff !== true) {
    filteredNavigation = navigation.filter(item => studentAllowed.includes(item.name));
  }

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
        <ButtonClose
          onClick={onClose}
          ariaLabel={t('closeAria')}
          size={28}
          className="button-close-sidebar"
          style={{
            background: "none",
            border: "none",
            fontSize: 28,
            color: "#888",
            zIndex: 200,
          }}
        />
        {/* Header */}
        <div className="owly-sidebar-header">
          <div className="owly-sidebar-logo-title">
            <img src={owlyLogo} alt={t('owlyLogoAlt')} className="owly-sidebar-logo" />
            <div>
              <h1 className="owly-sidebar-title">{t('title')}</h1>
              <p className="text-sm text-gray-500 no-margin">{t('subtitle')}</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="owly-sidebar-nav">
          {filteredNavigation.map((item) => {
            if (item.type === "logout") {
              return (
                <button
                  key={item.name}
                  className="owly-sidebar-nav-link owly-sidebar-logout-btn"
                  style={{ color: "#ef4444", background: "none", border: "none", cursor: "pointer" }}
                  onClick={handleLogout}
                >
                  <item.icon size={20} />
                  <span className="owly-sidebar-nav-link-text">{t(item.name)}</span>
                </button>
              );
            }
            return (
              <NavLink
                key={item.name}
                to={`/app/${item.href.replace(/^\/+/, "")}`}
                end={item.href === "/"}
                className={({ isActive }) =>
                  "owly-sidebar-nav-link" + (isActive ? " active" : "")
                }
                onClick={(e) => {
                  if (item.name === "Chat with Owly") {
                    // Ensure script is present and request open/maximize immediately
                    try { if (typeof window !== 'undefined' && typeof window.owlyOpenChatNow === 'function') { window.owlyOpenChatNow(); } } catch (_) {}
                    // Trigger chat open/maximize while allowing navigation to the route
                    try {
                      const frames = Array.from(document.querySelectorAll('iframe'));
                      const payloads = [
                        { type: 'owly-chat-open', isOpen: true, isMaximized: true },
                        { type: 'OPEN_CHAT', maximize: true },
                        { type: 'MAXIMIZE_CHAT' },
                      ];
                      frames.forEach((f) => {
                        try {
                          const src = f.getAttribute('src') || '';
                          const origin = src ? new URL(src).origin : '*';
                          if (f.contentWindow) {
                            payloads.forEach((p) => {
                              try { f.contentWindow.postMessage(p, origin); } catch (_) {}
                              try { f.contentWindow.postMessage(p, '*'); } catch (_) {}
                            });
                          }
                        } catch (_) {}
                      });
                      const api = (window && (window.OwlyChat || window.owlyChat || window.owly)) || null;
                      if (api) {
                        try { api.open?.(); } catch (_) {}
                        try { api.maximize?.(); } catch (_) {}
                        try { api.show?.(); } catch (_) {}
                      }
                    } catch (_) {}
                  }
                  if (window.innerWidth < 1024) {
                    onClose();
                  }
                }}
              >
                {item.name === "Chat with Owly" ? (
                  <img
                    src={owlyLogoSvg}
                    alt={t('owlyLogoAlt')}
                    style={{ width: 20, height: 20 }}
                  />
                ) : item.icon ? (
                  <item.icon size={20} />
                ) : null}
                <span className="owly-sidebar-nav-link-text">{t(item.name)}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="owly-sidebar-footer">
          <div className="owly-sidebar-avatar">
            {user && user.username ? user.username.charAt(0) : "?"}
          </div>
          <div className="owly-sidebar-user-info">
            <p className="owly-sidebar-user-name">
              {user && user.username ? user.username : t('guest')}
            </p>
            <p className="owly-sidebar-user-email">
              {user && user.email ? user.email : t('noEmail')}
            </p>
          </div>

        </div>
      </div>
    </>
  );
}
