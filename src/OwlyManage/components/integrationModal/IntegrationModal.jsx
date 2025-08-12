import React, { useState, useEffect, useContext } from "react";
import "./IntegrationModal.css";
import customFetch from "../../../helpers/axios";
import { UserContext } from "../../../UserContext";
import Combobox from "../Combobox/Combobox";
import ButtonClose from "../ButtonClose/ButtonClose";
import ButtonDelete from "../ButtonDelete/ButtonDelete";
import ButtonCancel from "../ButtonCancel/ButtonCancel";
import ButtonSave from "../ButtonSave/ButtonSave";
import { Plug } from "lucide-react";

export default function IntegrationModal({
  isOpen,
  onClose,
  integration,
  onSave,
  mode = "add",
  configData = null,
  isSaving = false,
  existingIntegrations = [],
  onDelete = null,
  isDeleting = false,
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
  const [platformList, setPlatformList] = useState([]); // options for combobox
  const [loadingPlatforms, setLoadingPlatforms] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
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

  // En modo add: cargar catálogo de integraciones y deshabilitar las ya integradas
  useEffect(() => {
    if (!token) return;

    const fetchOptions = async () => {
      setLoadingPlatforms(true);
      try {
        // Helpers
        const normalizeList = (data) =>
          Array.isArray(data?.results)
            ? data.results
            : Array.isArray(data)
            ? data
            : [];

        // 1) Catálogo completo de integraciones
        const respAll = await customFetch.get(
          "/api/integrations/integration/",
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const allIntegrations = normalizeList(respAll.data);

        // 2) Plataformas ya configuradas (para cruzar por id o nombre)
        const respConfigured = await customFetch.get(
          "/api/integrations/organization_platform/",
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const configured = normalizeList(respConfigured.data);
        const configuredIds = new Set(
          configured
            .map((c) => c.integration || c.integration_id)
            .filter((v) => v !== undefined && v !== null)
            .map((v) => (typeof v === "object" && v.id ? v.id : v))
        );

        const existingArray = Array.isArray(existingIntegrations)
          ? existingIntegrations
          : [];
        const existingNames = new Set(
          existingArray
            .map((i) => i.integration_name || i.name || i.display_name)
            .filter(Boolean)
            .map((s) => String(s).trim().toLowerCase())
        );
        const existingIds = new Set(
          existingArray
            .map((i) => i.id)
            .filter((id) => id !== undefined && id !== null)
        );

        // 3) Construir opciones; deshabilitar si ya existe por id o por nombre
        let options = allIntegrations.map((it) => {
          const label =
            it.display_name || it.name || it.integration_name || "Sin nombre";
          const byId = configuredIds.has(it.id) || existingIds.has(it.id);
          const byName = existingNames.has(String(label).trim().toLowerCase());
          return {
            value: (it.id ?? it.value)?.toString(),
            label,
            disabled: byId || byName,
          };
        });

        // Fallback: si el catálogo vino vacío, usar organization_platform como fuente para mostrar opciones
        if (!options.length) {
          options = configured.map((c) => {
            const label =
              c.name ||
              c.integration_name ||
              (c.integration &&
                (c.integration.display_name || c.integration.name)) ||
              "Sin nombre";
            const id = c.integration && (c.integration.id ?? c.integration);
            const byId = id ? configuredIds.has(id) : false;
            const byName = existingNames.has(String(label).toLowerCase());
            return {
              value: (id ?? c.id ?? label).toString(),
              label,
              disabled: byId || byName,
            };
          });
        }

        setPlatformList(options);
      } catch (error) {
        console.error("Error cargando integraciones/plataformas:", error);
        setPlatformList([]);
      } finally {
        setLoadingPlatforms(false);
      }
    };

    if (mode === "add") fetchOptions();
  }, [token, mode, existingIntegrations]);

  useEffect(() => {
    if (mode === "add") {
      // Elegir la primera opción habilitada
      const firstEnabled = platformList.find((o) => !o.disabled);
      setFormData({
        is_active: true,
        base_url: "",
        secret_key: "",
        client_id: "",
        callback_url: "",
        others_url: "",
        platform: firstEnabled ? firstEnabled.value : "",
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

  const handleConfirmDelete = async () => {
    if (!onDelete) return;
    await onDelete(integration);
    setShowDeleteConfirm(false);
  };

  if (!isOpen) return null;

  return (
    <div className="integration-modal-overlay">
      <div className="integration-modal">
        <div className="integration-modal-header">
          <div className="integration-modal-title-section">
            <Plug size={20} aria-hidden="true" stroke="var(--primary)" />
            <div className="integration-modal-title">
              {mode === "add" ? "Add Integration" : `Configure Integration`}
            </div>
          </div>
          <ButtonClose onClick={onClose} ariaLabel="Close"/>
        </div>
        <form onSubmit={handleSubmit} className="integration-modal-form">
          {/* Platform field en modo configure - en la parte superior */}
          {mode === "configure" && (
            <div className="integration-modal-field">
              <label style={{ fontWeight: "bold" }}>
                Platform: {integration?.display_name || "Sin nombre"}
              </label>
            </div>
          )}

          {/* Platform field en modo add */}
          {mode === "add" && (
            <>
              <div className="integration-modal-field">
                <label>Platform</label>
                {loadingPlatforms ? (
                  <div className="integration-modal-input">
                    Cargando plataformas...
                  </div>
                ) : (
                  <Combobox
                    value={formData.platform}
                    onChange={(value) => handleChange("platform", value)}
                    options={platformList}
                    label="Seleccionar plataforma"
                    className={
                      fieldErrors.platform
                        ? "integration-modal-input-error"
                        : ""
                    }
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
              style={{ fontFamily: "monospace", resize: "vertical" }}
            />
          </div>
          <div className={`integration-modal-actions ${mode === "configure" && onDelete ? "has-delete" : ""}`}>
            {mode === "configure" && onDelete && (
              <ButtonDelete
                onClick={() => setShowDeleteConfirm(true)}
                disabled={isSaving || isDeleting}
                ariaLabel="Delete integration"
              >
                Delete
              </ButtonDelete>
            )}
            <div className="integration-modal-actions-right">
              <ButtonCancel onClick={onClose} disabled={isSaving || isDeleting} />
              <ButtonSave
                type="submit"
                isEdit={mode === "configure"}
                isLoading={isSaving}
                disabled={isSaving || isDeleting}
              />
            </div>
          </div>
        </form>
        {showDeleteConfirm && (
          <div className="integration-delete-overlay" role="dialog" aria-modal="true">
            <div className="integration-delete-dialog">
              <h3 className="integration-delete-title">Delete integration</h3>
              <p className="integration-delete-message">
                Are you sure you want to delete this integration? This action cannot be undone.
              </p>
              <div className="integration-delete-actions">
                <ButtonCancel onClick={() => setShowDeleteConfirm(false)} disabled={isDeleting} />
                <ButtonDelete onClick={handleConfirmDelete} disabled={isDeleting}>
                  {isDeleting ? "Deleting..." : "Delete"}
                </ButtonDelete>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
