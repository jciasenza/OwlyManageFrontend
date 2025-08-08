import React, { useState, useEffect, useContext } from "react";
import { X } from "lucide-react";
import "./IntegrationModal.css";
import customFetch from "../../../helpers/axios";
import { UserContext } from "../../../UserContext";
import Combobox from "../Combobox/Combobox";

export default function IntegrationModal({
  isOpen,
  onClose,
  integration,
  onSave,
  mode = "add",
  configData = null,
  isSaving = false,
}) {
  const [formData, setFormData] = useState({
    is_active: true,
    base_url: "",
    secret_key: "",
    client_id: "",
    callback_url: "",
    others_url: "",
    platform: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [platformList, setPlatformList] = useState([]);
  const [loadingPlatforms, setLoadingPlatforms] = useState(false);
  const user = useContext(UserContext);

  // Obtener token del contexto o de la cookie
  function getCookie(name) {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(";").shift();
    return null;
  }
  
  const token =
    user?.access ||
    (() => {
      const cookie = getCookie("autenticator_user");
      if (cookie) {
        try {
          const userObj = JSON.parse(decodeURIComponent(cookie));
          return userObj.access;
        } catch (e) {
          return null;
        }
      }
      return null;
    })();

  // Cargar las opciones de plataforma desde la API
  useEffect(() => {
    if (!token) return;
    
    const fetchPlatforms = async () => {
      setLoadingPlatforms(true);
      try {
        const response = await customFetch.get(
          "/api/integrations/organization_platform",
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        
        if (Array.isArray(response.data)) {
          // Transformar los datos para el formato del dropdown
          const platforms = response.data.map(platform => ({
            value: platform.id.toString(),
            label: platform.name || platform.integration_name || 'Sin nombre'
          }));
          setPlatformList(platforms);
        } else {
          setPlatformList([]);
        }
      } catch (error) {
        console.error("Error al cargar las plataformas:", error);
        setPlatformList([]);
      } finally {
        setLoadingPlatforms(false);
      }
    };
    
    fetchPlatforms();
  }, [token]);

  useEffect(() => {
    if (mode === "add") {
      setFormData({
        is_active: true,
        base_url: "",
        secret_key: "",
        client_id: "",
        callback_url: "",
        others_url: "",
        platform: platformList.length > 0 ? platformList[0].value : "",
      });
    } else if (mode === "configure" && configData) {
      setFormData((prev) => ({
        ...prev,
        base_url: configData.base_url || "",
        secret_key: configData.secret_key || "",
        client_id: configData.client_id || "",
        callback_url: configData.callback_url || "",
        others_url: configData.others_url || "",
        platform: configData.platform || "",
      }));
    }
  }, [isOpen, mode, configData, integration, platformList]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const validateConfigFields = () => {
    const errors = {};
    if (!formData.base_url) errors.base_url = ["Este campo es requerido."];
    if (!formData.secret_key) errors.secret_key = ["Este campo es requerido."];
    if (!formData.client_id) errors.client_id = ["Este campo es requerido."];
    if (!formData.callback_url)
      errors.callback_url = ["Este campo es requerido."];
    if (mode === "add" && !formData.platform)
      errors.platform = ["Este campo es requerido."];
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // Validar campos config en ambos modos
    if (!validateConfigFields()) return;
    if (mode === "add") {
      onSave(formData);
    } else {
      // Solo pasar campos de config en configure
      const configPayload = {
        base_url: formData.base_url,
        secret_key: formData.secret_key,
        client_id: formData.client_id,
        callback_url: formData.callback_url,
        others_url: formData.others_url,
      };
      onSave(configPayload);
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="integration-modal-overlay">
      <div className="integration-modal">
        <div className="integration-modal-header">
          <div className="integration-modal-title">
            {mode === "add" ? "Add Integration" : `Configure Integration`}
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
          {/* Platform field en modo configure - en la parte superior */}
          {mode === "configure" && (
            <div className="integration-modal-field" style={{ marginBottom: '20px' }}>
              <label style={{ fontWeight: 'bold' }}>Platform</label>
              <div style={{ padding: '8px 0', fontSize: '16px' }}>
                {integration?.name || integration?.integration_name || 'Sin nombre'}
              </div>
            </div>
          )}
          
          {/* Platform field en modo add */}
          {mode === "add" && (
            <>
              <div className="integration-modal-field">
                <label>Platform</label>
                {loadingPlatforms ? (
                  <div className="integration-modal-input">Cargando plataformas...</div>
                ) : (
                  <Combobox
                    value={formData.platform}
                    onChange={(value) => handleChange("platform", value)}
                    options={platformList}
                    label="Seleccionar plataforma"
                    className={fieldErrors.platform ? "integration-modal-input-error" : ""}
                    buttonClass="integration-modal-input"
                  />
                )}
                {fieldErrors.platform && (
                  <div className="integration-modal-error">
                    {fieldErrors.platform[0]}
                  </div>
                )}
              </div>
              <div className="integration-modal-field">
                <label>
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) =>
                      handleChange("is_active", e.target.checked)
                    }
                  />{" "}
                  Active
                </label>
              </div>
            </>
          )}

          {/* Config fields (siempre en ambos modos) */}
          <div className="integration-modal-field">
            <label>Base URL</label>
            <input
              type="text"
              value={formData.base_url}
              onChange={(e) => handleChange("base_url", e.target.value)}
              className={`integration-modal-input${
                fieldErrors.base_url ? " integration-modal-input-error" : ""
              }`}
              required
              placeholder="http://www.example.com"
            />
            {fieldErrors.base_url && (
              <div className="integration-modal-error">
                {fieldErrors.base_url[0]}
              </div>
            )}
          </div>
          <div className="integration-modal-field">
            <label>Secret Key</label>
            <input
              type="text"
              value={formData.secret_key}
              onChange={(e) => handleChange("secret_key", e.target.value)}
              className="integration-modal-input"
              required
            />
            {fieldErrors.secret_key && (
              <div className="integration-modal-error">
                {fieldErrors.secret_key[0]}
              </div>
            )}
          </div>
          <div className="integration-modal-field">
            <label>Client ID</label>
            <input
              type="text"
              value={formData.client_id}
              onChange={(e) => handleChange("client_id", e.target.value)}
              className="integration-modal-input"
              required
            />
            {fieldErrors.client_id && (
              <div className="integration-modal-error">
                {fieldErrors.client_id[0]}
              </div>
            )}
          </div>
          <div className="integration-modal-field">
            <label>Callback URL</label>
            <input
              type="text"
              value={formData.callback_url}
              onChange={(e) => handleChange("callback_url", e.target.value)}
              className={`integration-modal-input${
                fieldErrors.callback_url ? " integration-modal-input-error" : ""
              }`}
              required
              placeholder="http://www.example.com/callback"
            />
            {fieldErrors.callback_url && (
              <div className="integration-modal-error">
                {fieldErrors.callback_url[0]}
              </div>
            )}
          </div>
          <div className="integration-modal-field">
            <label>Others URL (JSON)</label>
            <textarea
              value={formData.others_url}
              onChange={(e) => handleChange("others_url", e.target.value)}
              className="integration-modal-input"
              placeholder='{"url1": "https://example.com/api1", "url2": "https://example.com/api2"}'
              rows={5}
              style={{ fontFamily: 'monospace', resize: 'vertical' }}
            />
          </div>
          <div className="integration-modal-actions">
            <button
              type="button"
              onClick={onClose}
              className="integration-modal-btn"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="integration-modal-btn integration-modal-btn-primary"
              disabled={isSaving}
            >
              {isSaving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
