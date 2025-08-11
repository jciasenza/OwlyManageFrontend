import React, { useState, useEffect, useContext } from "react";
import { X, Save, Trash2, Star } from "lucide-react";
import "./UserLevelModal.css";
import { UserContext } from "../../../UserContext";

export default function UserLevelModal({ isOpen, onClose, level, onSave, onDelete }) {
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
      newErrors.code = "Code is required";
    } else if (formData.code.length > 20) {
      newErrors.code = "Code must be 20 characters or less";
    }

    if (!formData.name.trim()) {
      newErrors.name = "Name is required";
    } else if (formData.name.length > 50) {
      newErrors.name = "Name must be 50 characters or less";
    }

    if (!formData.token_limit.trim()) {
      newErrors.token_limit = "Token limit is required";
    } else {
      const tokenLimit = parseInt(formData.token_limit);
      if (isNaN(tokenLimit) || tokenLimit <= 0) {
        newErrors.token_limit = "Token limit must be a positive number";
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
        Object.keys(error.response.data).forEach(key => {
          if (Array.isArray(error.response.data[key])) {
            apiErrors[key] = error.response.data[key][0];
          } else {
            apiErrors[key] = error.response.data[key];
          }
        });
        setErrors(apiErrors);
      } else {
        setErrors({ general: "An error occurred. Please try again." });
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
      setErrors({ general: "Failed to delete level. It may be in use by users." });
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
              {level ? "Edit User Level" : "Create New User Level"}
            </h2>
          </div>
          <button
            onClick={handleClose}
            className="user-level-modal-close-btn"
            disabled={isLoading}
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
              Code *
            </label>
            <input
              type="text"
              id="code"
              name="code"
              value={formData.code}
              onChange={handleInputChange}
              className={`user-level-modal-input ${errors.code ? "error" : ""}`}
              placeholder="e.g., level_1, basic, premium"
              disabled={isLoading}
              maxLength={20}
            />
            {errors.code && (
              <span className="user-level-modal-error">{errors.code}</span>
            )}
          </div>

          <div className="user-level-modal-field">
            <label htmlFor="name" className="user-level-modal-label">
              Name *
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              className={`user-level-modal-input ${errors.name ? "error" : ""}`}
              placeholder="e.g., Basic Level, Premium Level"
              disabled={isLoading}
              maxLength={50}
            />
            {errors.name && (
              <span className="user-level-modal-error">{errors.name}</span>
            )}
          </div>

          <div className="user-level-modal-field">
            <label htmlFor="organization" className="user-level-modal-label">
              Organization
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
              Token Limit (per month) *
            </label>
            <input
              type="number"
              id="token_limit"
              name="token_limit"
              value={formData.token_limit}
              onChange={handleInputChange}
              className={`user-level-modal-input ${errors.token_limit ? "error" : ""}`}
              placeholder="e.g., 1000, 5000, 10000"
              disabled={isLoading}
              min="1"
            />
            {errors.token_limit && (
              <span className="user-level-modal-error">{errors.token_limit}</span>
            )}
          </div>

          <div className="user-level-modal-actions">
            {level && (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="user-level-modal-btn user-level-modal-btn-danger"
                disabled={isLoading}
              >
                <Trash2 size={16} />
                Delete
              </button>
            )}
            
            <div className="user-level-modal-actions-right">
              <button
                type="button"
                onClick={handleClose}
                className="user-level-modal-btn user-level-modal-btn-secondary"
                disabled={isLoading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="user-level-modal-btn user-level-modal-btn-primary"
                disabled={isLoading}
              >
                <Save size={16} />
                {isLoading ? "Saving..." : level ? "Update" : "Create"}
              </button>
            </div>
          </div>
        </form>

        {/* Delete Confirmation Modal */}
        {showDeleteConfirm && (
          <div className="user-level-confirm-overlay">
            <div className="user-level-confirm-modal">
              <h3 className="user-level-confirm-title">Delete User Level</h3>
              <p className="user-level-confirm-message">
                Are you sure you want to delete "{level?.name}"? This action cannot be undone.
                Users with this level may be affected.
              </p>
              <div className="user-level-confirm-actions">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="user-level-modal-btn user-level-modal-btn-secondary"
                  disabled={isLoading}
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  className="user-level-modal-btn user-level-modal-btn-danger"
                  disabled={isLoading}
                >
                  {isLoading ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
