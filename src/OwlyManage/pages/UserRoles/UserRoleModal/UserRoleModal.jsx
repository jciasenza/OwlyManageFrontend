import React, { useState, useEffect, useContext } from "react";
import { X, Star } from "lucide-react";
import "./UserRoleModal.css";
import MultiCombobox from "../../../components/MultiCombobox/MultiCombobox";
import Combobox from "../../../components/Combobox/Combobox";
import { UserContext } from "../../../../UserContext";
import ButtonDelete from "../../../components/ButtonDelete/ButtonDelete";
import ButtonCancel from "../../../components/ButtonCancel/ButtonCancel";
import ButtonSave from "../../../components/ButtonSave/ButtonSave";
import { useTranslation } from "react-i18next";
import customFetch from "../../../../helpers/axios";
import { normalizeApiResponse } from "../../../../helpers/apiUtils";

export default function UserRoleModal({ isOpen, onClose, role, onSave, onDelete }) {
  const { t } = useTranslation('userRoles');
  const userCtx = useContext(UserContext);
  const currentUserOrganization = userCtx?.organization || userCtx?.user?.organization_id || userCtx?.organization_id;
  
  const [formData, setFormData] = useState({
    name: "",
    credit_limit: "",
    allowed_llms: [],
    default_llm: "",
    have_admin_access: false,
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [llmOptions, setLlmOptions] = useState([]); // [{id, name}]

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;

    const fetchLlmsAndInit = async () => {
      try {
        // Fetch available LLM options
        const res = await customFetch.get("/api/organizations/organization/agents/");
        const normalized = normalizeApiResponse(res.data);
        const items = (normalized && (normalized.results || normalized)) || [];
        const options = Array.isArray(items)
          ? items
              .map((it) => ({ id: it?.id ?? it?.model_id, name: it?.name ?? it?.model_name ?? it?.display_name ?? it?.title }))
              .filter((o) => o.id !== undefined && o.id !== null && o.id !== '' && !!o.name)
          : [];
        if (!cancelled) setLlmOptions(options);

        const toIdArray = (arr) => {
          if (!Array.isArray(arr) || arr.length === 0) return [];
          const first = arr[0];
          const idSet = new Set(options.map((o) => String(o.id)));
          const nameToId = new Map(options.map((o) => [o.name, String(o.id)]));
          if (typeof first === 'number') return arr.map(String);
          if (typeof first === 'string') {
            return arr
              .map((s) => (idSet.has(s) ? s : nameToId.get(s)))
              .filter((v) => !!v);
          }
          if (typeof first === 'object' && first) {
            return arr
              .map((o) => {
                const id = o?.id ?? o?.model_id;
                return id != null ? String(id) : nameToId.get(o?.name);
              })
              .filter((id) => !!id);
          }
          return [];
        };

        const toId = (val) => {
          if (!val) return "";
          const idSet = new Set(options.map((o) => String(o.id)));
          if (typeof val === 'number') return String(val);
          if (typeof val === 'object') {
            const id = val?.id ?? val?.model_id;
            if (id != null) return String(id);
            const byName = options.find((o) => o.name === val?.name);
            return byName ? String(byName.id) : "";
          }
          if (typeof val === 'string') {
            if (idSet.has(val)) return val; // already an id
            const byName = options.find((o) => o.name === val);
            return byName ? String(byName.id) : "";
          }
          return "";
        };

        if (!cancelled) {
          if (role) {
            const allowedIds = toIdArray(role.allowed_llms);
            let defaultId = toId(role.default_llm);
            // Ensure default is among allowed
            if (defaultId && !allowedIds.includes(defaultId)) {
              defaultId = "";
            }
            setFormData({
              name: role.name || "",
              credit_limit: (role.credit_limit ?? "").toString(),
              allowed_llms: allowedIds,
              default_llm: defaultId,
              have_admin_access: role.have_admin_access || false,
            });
          } else {
            setFormData({
              name: "",
              credit_limit: "",
              allowed_llms: [],
              default_llm: "",
              have_admin_access: false,
            });
          }
          setErrors({});
          setShowDeleteConfirm(false);
        }
      } catch (e) {
        if (!cancelled) {
          setLlmOptions([]);
          // Still initialize form without LLMs
          if (role) {
            setFormData({
              name: role.name || "",
              credit_limit: (role.credit_limit ?? "").toString(),
              allowed_llms: [],
              default_llm: "",
              have_admin_access: role.have_admin_access || false,
            });
          } else {
            setFormData({ name: "", credit_limit: "", allowed_llms: [], default_llm: "", have_admin_access: false });
          }
          setErrors({});
          setShowDeleteConfirm(false);
        }
      }
    };

    fetchLlmsAndInit();
    return () => {
      cancelled = true;
    };
  }, [isOpen, role]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ""
      }));
    }
  };

  // Multi-select change for allowed_llms (store ids)
  const handleAllowedLlmsSelectChange = (e) => {
    const selectedIds = Array.from(e.target.selectedOptions).map((opt) => opt.value);
    setFormData((prev) => {
      const next = { ...prev, allowed_llms: selectedIds };
      // If default no longer in allowed, clear it
      if (next.default_llm && !selectedIds.includes(next.default_llm)) {
        next.default_llm = "";
      }
      return next;
    });
    if (errors.allowed_llms) {
      setErrors((prev) => ({ ...prev, allowed_llms: "" }));
    }
  };

  const handleDefaultLlmChange = (e) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, default_llm: value || "" }));
    if (errors.default_llm) {
      setErrors((prev) => ({ ...prev, default_llm: "" }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = t('modal.errors.nameRequired');
    } else if (formData.name.length > 50) {
      newErrors.name = t('modal.errors.nameMax');
    }

    // Credit limit is optional: empty => Unlimited (null)
    if (formData.credit_limit.trim() !== "") {
      const creditLimit = parseInt(formData.credit_limit, 10);
      if (isNaN(creditLimit) || creditLimit < 0) {
        newErrors.credit_limit = t('modal.errors.creditPositive');
      }
    }

    // If default_llm is set and allowed_llms provided, ensure membership
    if (formData.default_llm && Array.isArray(formData.allowed_llms) && formData.allowed_llms.length > 0) {
      if (!formData.allowed_llms.includes(formData.default_llm)) {
        newErrors.default_llm = t('modal.errors.defaultLLMInAllowed');
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    try {
      const submitData = {
        name: formData.name.trim(),
        credit_limit: formData.credit_limit.trim() === "" ? null : parseInt(formData.credit_limit, 10),
        organization: currentUserOrganization?.id || currentUserOrganization || null,
        // Send ids array (numbers)
        allowed_llms: Array.isArray(formData.allowed_llms) ? formData.allowed_llms : [],
        // Send id (number) or null
        default_llm: formData.default_llm || null,
        have_admin_access: formData.have_admin_access,
      };

      await onSave(submitData);
      onClose();
    } catch (error) {
      // Handle API errors
      if (error.response?.data) {
        const apiErrors = {};
        Object.keys(error.response.data).forEach((key) => {
          const val = error.response.data[key];
          if (Array.isArray(val)) {
            apiErrors[key] = val[0];
          } else if (typeof val === 'string') {
            apiErrors[key] = val;
          } else if (val && typeof val === 'object') {
            apiErrors[key] = JSON.stringify(val);
          }
        });
        setErrors(apiErrors);
      } else {
        setErrors({
          general: t('modal.errors.general')
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!role) return;
    
    setIsLoading(true);
    try {
      await onDelete(role.id);
      onClose();
    } catch (error) {
      setErrors({ general: t('modal.errors.delete') });
    } finally {
      setIsLoading(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="user-level-modal-overlay">
      <div className="user-level-modal">
        <div className="user-level-modal-header">
          <div className="user-level-modal-title-section">
            <Star className="user-level-modal-icon" size={20} />
            <h2 className="user-level-modal-title">
              {role ? t('modal.titleEdit') : t('modal.titleCreate')}
            </h2>
          </div>
          <button
            onClick={handleClose}
            className="user-level-modal-close-btn"
            disabled={isLoading}
            aria-label={t('modal.aria.close')}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="user-level-modal-form">
          {errors.general && (
            <div className="user-level-modal-error-general">
              {errors.general}
            </div>
          )}

          {/* Code is system-managed: hidden and non-editable */}

          <div className="user-level-modal-field">
            <label htmlFor="name" className="user-level-modal-label">
              {t('modal.fields.name')} *
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              className={`user-level-modal-input ${errors.name ? "error" : ""}`}
              placeholder={t('modal.fields.namePlaceholder')}
              disabled={isLoading}
              maxLength={50}
            />
            {errors.name && (
              <span className="user-level-modal-error">{errors.name}</span>
            )}
          </div>

          <div className="user-level-modal-field">
            <label htmlFor="organization" className="user-level-modal-label">
              {t('modal.fields.organization')}
            </label>
            <input
              type="text"
              id="organization"
              value={currentUserOrganization?.name || "Aulasneo"}
              className="user-level-modal-input"
              disabled
              readOnly
            />
          </div>

          <div className="user-level-modal-field">
            <label htmlFor="credit_limit" className="user-level-modal-label">
              {t('modal.fields.creditLimit')}
            </label>
            <input
              type="number"
              id="credit_limit"
              name="credit_limit"
              value={formData.credit_limit}
              onChange={handleInputChange}
              className={`user-level-modal-input ${errors.credit_limit ? "error" : ""}`}
              placeholder={t('modal.fields.creditPlaceholder')}
              disabled={isLoading}
              min="0"
            />
            {errors.credit_limit && (
              <span className="user-level-modal-error">{errors.credit_limit}</span>
            )}
          </div>

          <div className="user-level-modal-field">
            <label className="user-level-modal-checkbox-label">
              <input
                type="checkbox"
                name="have_admin_access"
                checked={formData.have_admin_access}
                onChange={handleInputChange}
                disabled={isLoading}
                className="user-level-modal-checkbox"
              />
              <span className="user-level-modal-checkbox-text">
                {t('modal.fields.haveAdminAccess')}
              </span>
            </label>
            {errors.have_admin_access && (
              <span className="user-level-modal-error">{errors.have_admin_access}</span>
            )}
          </div>

          {/* Allowed LLMs - dropdown multi-select with checkboxes */}
          <div className="user-level-modal-field">
            <label htmlFor="allowed_llms" className="user-level-modal-label">
              {t('modal.fields.allowedLLMs')}
            </label>
            <MultiCombobox
              id="allowed_llms"
              values={(formData.allowed_llms || []).map(String)}
              options={llmOptions.map((o) => ({ value: String(o.id), label: o.name }))}
              onChange={(vals) => {
                const selectedIds = Array.isArray(vals) ? vals.map(String) : [];
                setFormData((prev) => {
                  const next = { ...prev, allowed_llms: selectedIds };
                  if (next.default_llm && !selectedIds.includes(String(next.default_llm))) {
                    next.default_llm = "";
                  }
                  return next;
                });
                if (errors.allowed_llms) setErrors((prev) => ({ ...prev, allowed_llms: "" }));
              }}
              label={t('modal.fields.allowedLLMs')}
              className="combobox-full"
            />
            {errors.allowed_llms && (
              <span className="user-level-modal-error">{errors.allowed_llms}</span>
            )}
          </div>

          {/* Default LLM - select from allowed */}
          <div className="user-level-modal-field">
            <label htmlFor="default_llm" className="user-level-modal-label">
              {t('modal.fields.defaultLLM')}
            </label>
            <Combobox
              id="default_llm"
              value={String(formData.default_llm || "")}
              options={(llmOptions.filter((o) => (formData.allowed_llms || []).map(String).includes(String(o.id))) || [])
                .map((o) => ({ value: String(o.id), label: o.name }))}
              onChange={(val) => {
                const value = String(val || "");
                setFormData((prev) => ({ ...prev, default_llm: value }));
                if (errors.default_llm) setErrors((prev) => ({ ...prev, default_llm: "" }));
              }}
              label={t('modal.fields.selectDefaultLLM')}
              className="combobox-full"
            />
            {errors.default_llm && (
              <span className="user-level-modal-error">{errors.default_llm}</span>
            )}
          </div>

          <div className="user-level-modal-actions">
            {role && (
              <div className="user-level-modal-actions-left">
                <ButtonDelete
                  onClick={() => setShowDeleteConfirm(true)}
                  disabled={isLoading}
                  ariaLabel={t('modal.aria.deleteRole')}
                />
              </div>
            )}
            
            <div className="user-level-modal-actions-right">
              <ButtonCancel onClick={handleClose} disabled={isLoading} />
              <ButtonSave
                type="submit"
                isEdit={!!role}
                isLoading={isLoading}
                disabled={isLoading}
              />
            </div>
          </div>
        </form>

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="user-level-confirm-overlay">
            <div className="user-level-confirm-modal">
              <h3 className="user-level-confirm-title">{t('modal.delete.title')}</h3>
              <p className="user-level-confirm-message">
                {t('modal.delete.message', { name: role?.name })}
              </p>
              <div className="user-level-confirm-actions">
                <ButtonCancel
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={isLoading}
                />
                <ButtonDelete
                  onClick={handleDelete}
                  disabled={isLoading}
                  ariaLabel={t('modal.aria.confirmDeleteRole')}
                >
                  {isLoading ? t('modal.delete.deleting') : t('common:buttons.delete')}
                </ButtonDelete>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
