import React, { useState, useEffect, useContext } from "react";
import { X } from "lucide-react";
import Combobox from "../Combobox/Combobox";
import { UserContext } from "../../../UserContext";
import customFetch from "../../../helpers/axios";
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
    organization_id: "",
    base_url: "",
    secret_key: "",
    client_id: "",
    callback_url: ""
  });
  const [organizationOptions, setOrganizationOptions] = useState([]);
  const { token } = useContext(UserContext);

  useEffect(() => {
    setFormData({
      organization_id: configData?.organization_id || "",
      base_url: configData?.base_url || "",
      secret_key: configData?.secret_key || "",
      client_id: configData?.client_id || "",
      callback_url: configData?.callback_url || ""
    });
  }, [configData, isOpen]);

  useEffect(() => {
    async function fetchOrganizations() {
      try {
        const response = await customFetch.get('/api/organizations/organization/dropdown/', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setOrganizationOptions(
          response.data.map(org => ({
            value: org.id,
            label: org.name || `Org #${org.id}`
          }))
        );
      } catch (error) {
        setOrganizationOptions([]);
      }
    }
    if (isOpen) fetchOrganizations();
  }, [isOpen, token]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const [fieldErrors, setFieldErrors] = useState({});

  const handleSubmit = (e) => {
    e.preventDefault();
    setFieldErrors({}); // Limpiar errores previos

    // Solo se envía organization_id y campos técnicos
    const platformFields = {
      organization_id: formData.organization_id,
      base_url: formData.base_url,
      secret_key: formData.secret_key,
      client_id: formData.client_id,
      callback_url: formData.callback_url,
      integration_id: integration && typeof integration.id === 'number' ? integration.id : '',
    };

    onSave({ integrationFields: {}, platformFields, onError: setFieldErrors });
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
            <label>Organization</label>
            <Combobox
              value={formData.organization_id}
              options={organizationOptions}
              onChange={value => handleChange("organization_id", value)}
              label="Organization"
            />
            {fieldErrors.organization_id && (
              <div className="integration-modal-error">{fieldErrors.organization_id[0]}</div>
            )}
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
