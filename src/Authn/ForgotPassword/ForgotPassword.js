import React, { useState } from "react";
import "./ForgotPassword.css";

function ForgotPassword({ onCancel }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus("");
    try {
      const resetUrl =
        process.env.NODE_ENV === "production"
          ? process.env.REACT_APP_BASE_URL_PROD + "/api/auth/password-reset/"
          : process.env.REACT_APP_BASE_URL_DEV + "/api/auth/password-reset/";
      const response = await fetch(resetUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (response.ok) {
        setStatus(
          data.message ||
            "If an account with that email exists, you will receive instructions to reset your password."
        );
      } else {
        setStatus(data.message || "Could not send recovery email.");
      }
    } catch {
      setStatus("Network error while trying to recover password.");
    }
  };

  return (
    <div className="forgot-password-container">
      <form className="forgot-password-form" onSubmit={handleSubmit}>
        <p>
          Enter your email address and we will send you a link to reset your
          password.
        </p>
        <div className="forgot-password-actions">
          <input
            className="forgot-password-input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your email"
            required
          />
          <div className="forgot-password-buttons">
            <button type="submit">Send</button>
            <button type="button" onClick={onCancel}>
              Cancel
            </button>
          </div>
        </div>
        {status && <div className="forgot-password-status">{status}</div>}
      </form>
    </div>
  );
}
export default ForgotPassword;
