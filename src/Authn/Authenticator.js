import React, { useEffect, useContext } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./Autenticator.css";

import LoginForm from "./LoginForm/LoginForm";
import ForgotPassword from "./ForgotPassword/ForgotPassword";
import Register from "./Register/Register";
import ResetPassword from "./ResetPassword/ResetPassword";
import owlyLogo from "../OwlyManage/assets/owly-logo.png";
import { UserContext } from "../UserContext";
import { getUserCookie, clearAllAuthData } from "../context/cookieUtils";

export async function logoutUser(setUser, useProd = true) {
  console.log('🔴 logoutUser called - Stack trace:');
  console.trace();
  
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
    const logoutUrl = process.env.NODE_ENV === "production"
        ? process.env.REACT_APP_BASE_URL_PROD + "/api/auth/logout/"
        : process.env.REACT_APP_BASE_URL_DEV + "/api/auth/logout/";
    await fetch(logoutUrl, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch (error) {
    console.warn('Error during logout API call:', error);
  }
  
  // Limpiar completamente todos los datos de autenticación
  clearAllAuthData();
  
  // Notificar logout a todas las aplicaciones conectadas (como el chat)
  try {
    // Notificar a ventanas/iframes hijos
    if (window.frames && window.frames.length > 0) {
      for (let i = 0; i < window.frames.length; i++) {
        window.frames[i].postMessage({ 
          type: "SSO_LOGOUT" 
        }, "*");
      }
    }
    
    // Notificar a la ventana padre (si estamos en iframe)
    if (window.parent !== window) {
      window.parent.postMessage({ 
        type: "SSO_LOGOUT" 
      }, "*");
    }
    
    // Notificar a otras pestañas/ventanas del mismo dominio usando localStorage
    localStorage.setItem('logout-event', Date.now().toString());
    localStorage.removeItem('logout-event');
  } catch (error) {
    console.warn('Error notifying logout to connected applications:', error);
  }
  
  if (setUser) setUser(null);
}

export default function Authenticator({ setUser, onAuthenticated }) {
  const navigate = useNavigate();
  const params = useParams();
  const user = useContext(UserContext);

  // Redirige a /app si el usuario está logueado y es staff
  useEffect(() => {
    if (user && user.is_staff === true) {
      navigate("/app", { replace: true });
    }
  }, [user, navigate]);

  // Extraer uid y token de los parámetros de la URL
  const { uid, token } = params;

  // Render según la ruta
  const path = window.location.pathname;

  // Si la ruta incluye /reset_password/ con parámetros
  if (path.includes("/reset_password/") && uid && token) {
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
