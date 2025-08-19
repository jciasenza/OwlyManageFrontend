import React, { useState, useEffect, useContext } from "react";
import { X, Star } from "lucide-react";
import "./UserLevelModal.css";
import { UserContext } from "../../../../UserContext";
import ButtonDelete from "../../../components/ButtonDelete/ButtonDelete";
import ButtonCancel from "../../../components/ButtonCancel/ButtonCancel";
import ButtonSave from "../../../components/ButtonSave/ButtonSave";
import { useTranslation } from "react-i18next";

export default function UserLevelModal({ isOpen, onClose, level, onSave, onDelete }) {
  const { t } = useTranslation('userLevels');
  const userCtx = useContext(UserContext);
  const currentUserOrganization = userCtx?.organization || userCtx?.user?.organization_id || userCtx?.organization_id;
  
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    token_limit: "",
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (level) {
        setFormData({
          code: level.code || "",
          name: level.name || "",
          token_limit: level.token_limit?.toString() || "",
        });
      } else {
        setFormData({
          code: "",
          name: "",
          token_limit: "",
        });
      }
      setErrors({});
      setShowDeleteConfirm(false);
    }
  }, [isOpen, level]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ""
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.code.trim()) {
      newErrors.code = t('modal.errors.codeRequired');
    } else if (formData.code.length > 20) {
      newErrors.code = t('modal.errors.codeMax');
    }

    if (!formData.name.trim()) {
      newErrors.name = t('modal.errors.nameRequired');
    } else if (formData.name.length > 50) {
      newErrors.name = t('modal.errors.nameMax');
    }

    if (!formData.token_limit.trim()) {
      newErrors.token_limit = t('modal.errors.tokenRequired');
    } else {
      const tokenLimit = parseInt(formData.token_limit);
      if (isNaN(tokenLimit) || tokenLimit <= 0) {
        newErrors.token_limit = t('modal.errors.tokenPositive');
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
        code: formData.code.trim(),
        name: formData.name.trim(),
        token_limit: parseInt(formData.token_limit),
        organization: currentUserOrganization?.id || currentUserOrganization || null,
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
    if (!level) return;
    
    setIsLoading(true);
    try {
      await onDelete(level.id);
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
              {level ? t('modal.titleEdit') : t('modal.titleCreate')}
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

          <div className="user-level-modal-field">
            <label htmlFor="code" className="user-level-modal-label">
              {t('modal.fields.code')} *
            </label>
            <input
              type="text"
              id="code"
              name="code"
              value={formData.code}
              onChange={handleInputChange}
              className={`user-level-modal-input ${errors.code ? "error" : ""}`}
              placeholder={t('modal.fields.codePlaceholder')}
              disabled={isLoading}
              maxLength={20}
            />
            {errors.code && (
              <span className="user-level-modal-error">{errors.code}</span>
            )}
          </div>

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
            <label htmlFor="token_limit" className="user-level-modal-label">
              {t('modal.fields.tokenLimit')} *
            </label>
            <input
              type="number"
              id="token_limit"
              name="token_limit"
              value={formData.token_limit}
              onChange={handleInputChange}
              className={`user-level-modal-input ${errors.token_limit ? "error" : ""}`}
              placeholder={t('modal.fields.tokenPlaceholder')}
              disabled={isLoading}
              min="1"
            />
            {errors.token_limit && (
              <span className="user-level-modal-error">{errors.token_limit}</span>
            )}
          </div>

          <div className={`user-level-modal-actions ${level ? "has-delete" : ""}`}>
            {level && (
              <ButtonDelete
                onClick={() => setShowDeleteConfirm(true)}
                disabled={isLoading}
                ariaLabel={t('modal.aria.deleteLevel')}
              />
            )}
            
            <div className="user-level-modal-actions-right">
              <ButtonCancel onClick={handleClose} disabled={isLoading} />
              <ButtonSave
                type="submit"
                isEdit={!!level}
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
                {t('modal.delete.message', { name: level?.name })}
              </p>
              <div className="user-level-confirm-actions">
                <ButtonCancel
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={isLoading}
                />
                <ButtonDelete
                  onClick={handleDelete}
                  disabled={isLoading}
                  ariaLabel={t('modal.aria.confirmDeleteLevel')}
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
