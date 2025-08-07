import React, { useState, useEffect, useContext } from "react";
import { X } from "lucide-react";
import { UserContext } from "../../../UserContext";
import "./IntegrationModal.css";

export default function IntegrationConfigureModal({
  isOpen,
  onClose,
  integration,
  configData, // datos actuales de configuración (puede ser null)
  onSave,
  isSaving,
}) {
  const [formData, setFormData] = useState({
    base_url: "",
    secret_key: "",
    client_id: "",
    callback_url: ""
  });
  const user = useContext(UserContext);
console.log(user);
  useEffect(() => {
    setFormData({
      base_url: configData?.base_url || "",
      secret_key: configData?.secret_key || "",
      client_id: configData?.client_id || "",
      callback_url: configData?.callback_url || ""
    });
  }, [configData, isOpen]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const [fieldErrors, setFieldErrors] = useState({});

  const handleSubmit = (e) => {
    e.preventDefault();
    // Validar campos requeridos
    const errors = {};
    if (!formData.base_url) errors.base_url = ["Este campo es requerido."];
    if (!formData.secret_key) errors.secret_key = ["Este campo es requerido."];
    if (!formData.client_id) errors.client_id = ["Este campo es requerido."];
    if (!formData.callback_url) errors.callback_url = ["Este campo es requerido."];
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    // Construir objeto de configuración para guardar
    const organization_id = user?.organization_id || (user?.organization && user.organization.id);
    const platformFields = {
      base_url: formData.base_url,
      secret_key: formData.secret_key,
      client_id: formData.client_id,
      callback_url: formData.callback_url,
      organization_id,
    };
    onSave(platformFields);
  };

  if (!isOpen) return null;

  return (
    <div className="integration-modal-overlay">
      <div className="integration-modal">
        <div className="integration-modal-header">
          <div className="integration-modal-title">
            {integration ? `Configure Integration` : `Add Integration`}
          </div>
          <button
            onClick={onClose}
            className="integration-modal-close"
            aria-label="Close"
          >
            <X size={22} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="integration-modal-form">
          <div className="integration-modal-field">
            <label>Platform</label>
            <input
              type="text"
              value={integration?.name || integration?.integration_name || ''}
              className="integration-modal-input"
              readOnly
              disabled
            />
          </div>
          <div className="integration-modal-field">
            <label>Base URL</label>
            <input
              type="text"
              value={formData.base_url}
              onChange={e => handleChange("base_url", e.target.value)}
              className={`integration-modal-input${fieldErrors.base_url ? ' integration-modal-input-error' : ''}`}
              required
              placeholder="http://www.example.com"
            />
            {fieldErrors.base_url && (
              <div className="integration-modal-error">{fieldErrors.base_url[0]}</div>
            )}
          </div>
          <div className="integration-modal-field">
            <label>Secret Key</label>
            <input
              type="text"
              value={formData.secret_key}
              onChange={e => handleChange("secret_key", e.target.value)}
              className="integration-modal-input"
              required
            />
          </div>
          <div className="integration-modal-field">
            <label>Client ID</label>
            <input
              type="text"
              value={formData.client_id}
              onChange={e => handleChange("client_id", e.target.value)}
              className="integration-modal-input"
              required
            />
          </div>
          <div className="integration-modal-field">
            <label>Callback URL</label>
            <input
              type="text"
              value={formData.callback_url}
              onChange={e => handleChange("callback_url", e.target.value)}
              className={`integration-modal-input${fieldErrors.callback_url ? ' integration-modal-input-error' : ''}`}
              required
              placeholder="http://www.example.com/callback"
            />
            {fieldErrors.callback_url && (
              <div className="integration-modal-error">{fieldErrors.callback_url[0]}</div>
            )}
          </div>
          <div className="integration-modal-actions">
            <button type="button" onClick={onClose} className="integration-modal-btn">
              Cancel
            </button>
            <button type="submit" className="integration-modal-btn integration-modal-btn-primary" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
