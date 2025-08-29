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
    name: "",
    credit_limit: "",
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (level) {
        setFormData({
          name: level.name || "",
          credit_limit: (level.credit_limit ?? "").toString(),
        });
      } else {
        setFormData({
          name: "",
          credit_limit: "",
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

          {/* Modal Footer */}
          <div className="user-level-modal-footer-reorganized">
            {/* Cancel and Save buttons */}
            <div className="user-level-modal-actions-right">
              <ButtonCancel onClick={handleClose} disabled={isLoading} />
              <ButtonSave
                type="submit"
                isEdit={!!level}
                isLoading={isLoading}
                disabled={isLoading}
              />
            </div>
            
            {/* Delete button - full width at bottom */}
            {level && (
              <div className="user-level-delete-button-full-width">
                <ButtonDelete
                  onClick={() => setShowDeleteConfirm(true)}
                  disabled={isLoading}
                  ariaLabel={t('modal.aria.deleteLevel')}
                  className="user-level-delete-button-full"
                />
              </div>
            )}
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
