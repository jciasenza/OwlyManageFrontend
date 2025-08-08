import React, { useState, useEffect } from "react";
import "./ResetPassword.css";

export default function ResetPassword({ onCancel, uid, token }) {
  const [new_password, setNewPassword] = useState("");
  const [new_password_confirm, setNewPasswordConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);
  const [countdown, setCountdown] = useState(null);

  // Efecto para manejar la cuenta regresiva
  useEffect(() => {
    if (countdown !== null && countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0) {
      onCancel(); // Redirige al login cuando llega a 0
    }
  }, [countdown, onCancel]);

  // Validar que uid y token estén presentes
  if (!uid || !token) {
    return (
      <div className="reset-container">
        <h2 className="reset-title">Reset Password</h2>
        <div className="reset-error">
          Invalid or missing reset link. Please request a new password reset.
        </div>
        <button
          className="reset-login-btn"
          onClick={onCancel}
          style={{ marginTop: 16 }}
        >
          Go to login
        </button>
      </div>
    );
  }

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!new_password || !new_password_confirm) {
      setError("Complete all fields");
      return;
    }
    try {
      const signupUrl =
        process.env.NODE_ENV === "production"
          ? process.env.REACT_APP_BASE_URL_PROD +
            `/api/auth/password-reset-confirm/${uid}/${token}/`
          : process.env.REACT_APP_BASE_URL_DEV +
            `/api/auth/password-reset-confirm/${uid}/${token}/`;
      const response = await fetch(signupUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          new_password,
          new_password_confirm,
        }),
      });
      if (!response.ok) {
        const data = await response.json();
        if (typeof data === "object" && data !== null && !Array.isArray(data)) {
          const fieldLabels = {
            new_password: "Password",
            new_password_confirm: "Confirm password",
            password: "Password",
          };
          const mensajes = Object.entries(data).flatMap(([field, msgs]) => {
            const label = fieldLabels[field] || field;
            return Array.isArray(msgs)
              ? msgs.map((msg) => `${label}: ${msg}`)
              : [`${label}: ${msgs}`];
          });
          setError(mensajes);
        } else if (data.message) {
          setError(data.message);
        } else {
          setError("Error during password reset. Please try again.");
        }
        return;
      }
      const data = await response.json();
      if (response.ok) {
        setSuccess(data.message || data.detail || "Password has been reset successfully.");
        
        // Iniciar cuenta regresiva de 3 segundos
        setCountdown(3);
        
        return;
      } else {
        setError(data.message || data.detail || JSON.stringify(data));
      }
    } catch (err) {
      setError("Error during password reset");
    }
  };

  return (
    <div className="reset-container">
      <h2 className="reset-title">Reset Password</h2>
      {success ? (
        <div className="reset-success-block">
          <div className="reset-success">{success}</div>
          <p style={{ fontSize: '14px', color: '#666', marginTop: '8px' }}>
            {countdown !== null ? 
              `Redirecting to login in ${countdown} seconds...` : 
              "You will be redirected to login in a few seconds..."
            }
          </p>
          <button
            className="reset-login-btn"
            onClick={onCancel}
            style={{ marginTop: 16 }}
          >
            Go to login now
          </button>
        </div>
      ) : (
        <>
          <p className="reset-text">Please enter your new password</p>
          <form onSubmit={handleResetPassword} className="reset-form">
            <label htmlFor="password">Password:</label>
            <div className="password-input-wrapper-reset">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                value={new_password}
                onChange={(e) => setNewPassword(e.target.value)}
                className="reset-input-password"
                required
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
            <label htmlFor="password_confirm">Confirm password:</label>
            <div className="password-input-wrapper-reset">
              <input
                type={showPasswordConfirm ? "text" : "password"}
                placeholder="Confirm password"
                value={new_password_confirm}
                onChange={(e) => setNewPasswordConfirm(e.target.value)}
                className="reset-input-password"
                required
              />
              <button
                type="button"
                className="password-toggle-btn-auth"
                aria-label={
                  showPasswordConfirm ? "Hide password" : "Show password"
                }
                onClick={() => setShowPasswordConfirm((v) => !v)}
                tabIndex={0}
              >
                {showPasswordConfirm ? (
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
            {Array.isArray(error) ? (
              <ul className="reset-error-list">
                {error.map((msg, idx) => (
                  <li key={idx} className="reset-error">
                    {msg}
                  </li>
                ))}
              </ul>
            ) : (
              error && <div className="reset-error">{error}</div>
            )}
            <div className="reset-buttons">
              <button type="submit" className="reset-button">
                Confirm
              </button>
              <button
                type="button"
                className="reset-button"
                onClick={() => onCancel()}
              >
                Cancel
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
