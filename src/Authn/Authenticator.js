import React, { useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import "./Autenticator.css";

import LoginForm from "./LoginForm/LoginForm";
import ForgotPassword from "./ForgotPassword/ForgotPassword";
import Register from "./Register/Register";
import ResetPassword from "./ResetPassword/ResetPassword";
import owlyLogo from "../OwlyManage/assets/owly-logo.png";
import { UserContext } from "../UserContext";
import { getUserCookie, removeUserCookie } from "../context/cookieUtils";

export async function logoutUser(setUser) {
  const user = getUserCookie();
  // Manejo defensivo: intenta obtener el token de varias formas
  let token = null;
  if (user) {
    if (user.access) {
      token = user.access;
    } else if (user.token) {
      token = user.token;
    } else if (user?.tokens?.access) {
      token = user.tokens.access;
    }
  }

  try {
    const logoutUrl =
      process.env.NODE_ENV === "production"
        ? process.env.REACT_APP_BASE_URL_PROD + "/api/auth/logout/"
        : process.env.REACT_APP_BASE_URL_DEV + "/api/auth/logout/";
    await fetch(logoutUrl, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch {}
  if (setUser) setUser(null);
  removeUserCookie();
}

export default function Authenticator({ setUser, onAuthenticated }) {
  const navigate = useNavigate();
  const user = useContext(UserContext);

  // Redirige a /app si el usuario está logueado y es staff
  useEffect(() => {
    if (user && user.is_staff === true) {
      navigate("/app", { replace: true });
    }
  }, [user, navigate]);

  // Permite extraer uid y token de URLs
  let uid = null;
  let token = null;
  const search = window.location.search;
  if (search.includes("showResetPassword=true")) {
    // Busca si hay un path extra después de los query params
    const match = search.match(
      /showResetPassword=true\/?([^/&?]+)?\/?([^/&?]+)?/
    );
    if (match && match[1] && match[2]) {
      uid = match[1];
      token = match[2];
    }
  }

  // Render según la ruta
  const path = window.location.pathname;

  if (path === "/reset_password") {
    return (
      <div className="chatbot-auth-bg">
        <div className="chatbot-auth-box">
          <img src={owlyLogo} alt="Owly Logo" />
          <ResetPassword
            uid={uid}
            token={token}
            onCancel={() => navigate("/login")}
          />
        </div>
      </div>
    );
  }

  if (path === "/register") {
    return (
      <div className="chatbot-auth-bg">
        <div className="chatbot-auth-box">
          <img src={owlyLogo} alt="Owly Logo" />
          <Register onBack={() => navigate("/login")} />
        </div>
      </div>
    );
  }

  if (path === "/forgot_password") {
    return (
      <div className="chatbot-auth-bg">
        <div className="chatbot-auth-box">
          <img src={owlyLogo} alt="Owly Logo" />
          <ForgotPassword onCancel={() => navigate("/login")} />
        </div>
      </div>
    );
  }

  if (path === "/login" || path === "/") {
    return (
      <div className="chatbot-auth-bg">
        <div className="chatbot-auth-box">
          <img src={owlyLogo} alt="Owly Logo" />
          <LoginForm
            setUser={setUser}
            onAuthenticated={onAuthenticated}
            onRegisterLink={() => navigate("/register")}
          />
          <div className="auth-buttons">
            <button
              type="button"
              className="forgot-password-link"
              onClick={() => navigate("/forgot_password")}
              style={{ marginTop: 8 }}
            >
              Forgot your password?
            </button>
          </div>
        </div>
      </div>
    );
  }

  // fallback
  return null;
}
