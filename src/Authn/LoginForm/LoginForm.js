import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./LoginForm.css";
import { setUserCookie } from "../../context/cookieUtils";
import { initiateSSOLogin } from "../../utils/ssoUtils";


export default function LoginForm({
  setUser,
  onAuthenticated,
  onRegisterLink,
  useProd = true
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSSOLogin = () => {
    try {
      initiateSSOLogin(useProd);
    } catch (err) {
      setError("SSO login failed. Please try again.");
      console.error("SSO login error:", err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const loginUrl = process.env.NODE_ENV === "production"
          ? process.env.REACT_APP_BASE_URL_PROD + "/api/auth/login/"
          : process.env.REACT_APP_BASE_URL_DEV + "/api/auth/login/";

      const response = await fetch(loginUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();

      if (!response.ok) {
        let errorMsg = "Login failed. Please check your username and password.";
        if (response.status === 401 || response.status === 403) {
          errorMsg = "Invalid credentials. Please try again.";
        } else if (response.status >= 500) {
          errorMsg = "Server error. Please try again later.";
        } else if (response.status === 0) {
          errorMsg = "Network error. Please check your connection.";
        } else if (typeof data === "object" && data !== null && !Array.isArray(data)) {
          const fieldLabels = {
            username: "Username",
            password: "Password",
          };
          const messages = Object.entries(data).flatMap(([field, msgs]) => {
            // Si es non_field_errors con mensaje español de credenciales, reemplaza por inglés
            if (field === "non_field_errors" && Array.isArray(msgs)) {
              return msgs.map(msg =>
                msg.includes("No es posible iniciar sesión")
                  ? "Invalid credentials. Please try again."
                  : msg
              );
            }
            const label = fieldLabels[field] || field;
            return Array.isArray(msgs)
              ? msgs.map((msg) => `${label}: ${msg}`)
              : [`${label}: ${msgs}`];
          });
          errorMsg = messages.join("\n");
        } else if (data && (data.detail || data.message)) {
          errorMsg = data.detail || data.message;
        }
        setError(errorMsg);
        return;
      }
      if (data.access && data.user && data.refresh) {
        const organization = data.organization || data.user.organization;
        const organization_id = data.organization_id || (organization && organization.id) || (data.user.organization_id);
        const userObj = {
          username: data.user.username,
          email: data.user.email,
          access: data.access,
          refresh: data.refresh,
          is_staff: data.user.is_staff,
          organization_id,
          organization,
        };
        setUserCookie(userObj);
        if (setUser) setUser(userObj);

        if (onAuthenticated) onAuthenticated(userObj);
        navigate("/app", { replace: true });
      } else {
        setError("No access token received. Please try again.");
      }
    } catch (err) {
      setError("Network or server error. Please try again later.");
    }
  };

  return (
    <div>
      <h2>Login Owly</h2>
      <p className="register-text">
        If you haven't created an account yet, please{" "}
        <button
          type="button"
          className="as-link"
          onClick={(e) => {
            e.preventDefault();
            if (onRegisterLink) onRegisterLink();
          }}
        >
          register
        </button>{" "}
        first.
      </p>
      <form className="login-form" onSubmit={handleSubmit}>
        <input
          type="text"
          name="username"
          placeholder="Username or Email"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
          className="login-input"
        />
        <div className="password-input-wrapper">
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="login-input-password"
          />
          <button
            type="button"
            className="password-toggle-btn-auth"
            aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={() => setShowPassword((v) => !v)}
            tabIndex={0}
          >
            {showPassword ? (
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#888"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M1 1l22 22" />
                <path d="M17.94 17.94A10.05 10.05 0 0 1 12 19C7 19 2.73 15.11 1 12c.74-1.32 1.81-2.87 3.22-4.29M9.53 9.53A3.5 3.5 0 0 1 12 8.5a3.5 3.5 0 0 1 3.5 3.5c0 .47-.09.91-.26 1.32" />
              </svg>
            ) : (
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#888"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <ellipse cx="12" cy="12" rx="10" ry="7" />
                <circle cx="12" cy="12" r="3.5" />
              </svg>
            )}
          </button>
        </div>
        {error && (
          <div className="login-error" style={{
            maxWidth: "100%",
            whiteSpace: "pre-line",
            overflow: "hidden",
            textOverflow: "ellipsis",
            minHeight: 32,
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}>{error}</div>
        )}
        <button type="submit" className="login-button">
          Login
        </button>
      </form>
      
      <div className="sso-section" style={{ marginTop: "16px", textAlign: "center" }}>
        <div style={{ 
          display: "flex", 
          alignItems: "center", 
          margin: "16px 0",
          color: "#666"
        }}>
          <div style={{ flex: 1, height: "1px", backgroundColor: "#ddd" }}></div>
          <span style={{ padding: "0 16px", fontSize: "14px" }}>or</span>
          <div style={{ flex: 1, height: "1px", backgroundColor: "#ddd" }}></div>
        </div>
        <button 
          type="button" 
          className="sso-button"
          onClick={handleSSOLogin}
          style={{
            width: "100%",
            padding: "12px",
            backgroundColor: "#4285f4",
            color: "white",
            border: "none",
            borderRadius: "4px",
            fontSize: "16px",
            cursor: "pointer",
            transition: "background-color 0.2s"
          }}
          onMouseOver={(e) => e.target.style.backgroundColor = "#3367d6"}
          onMouseOut={(e) => e.target.style.backgroundColor = "#4285f4"}
        >
          Login with SSO
        </button>
      </div>
      
    </div>
  );
}
