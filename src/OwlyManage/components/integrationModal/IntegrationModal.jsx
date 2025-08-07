import React, { useState, useEffect } from "react";
import { X } from "lucide-react";
import "./IntegrationModal.css";

export default function IntegrationModal({
  isOpen,
  onClose,
  integration,
  onSave,
}) {
  const [formData, setFormData] = useState({
    display_name: "",
    name: "",
    is_active: true,
  });

  useEffect(() => {
    // Siempre inicializa el formulario vacío para alta
    setFormData({
      display_name: "",
      name: "",
      is_active: true,
    });
  }, [isOpen]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="integration-modal-overlay">
      <div className="integration-modal">
        <div className="integration-modal-header">
          <div className="integration-modal-title">
            {integration ? `Edit Integration` : `Add Integration`}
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
            <label>Display Name</label>
            <input
              type="text"
              value={formData.display_name}
              onChange={e => handleChange("display_name", e.target.value)}
              required
              className="integration-modal-input"
            />
          </div>
          <div className="integration-modal-field">
            <label>Name (Description)</label>
            <input
              type="text"
              value={formData.name}
              onChange={e => handleChange("name", e.target.value)}
              required
              className="integration-modal-input"
            />
          </div>
          <div className="integration-modal-field">
            <label>
              <input
                type="checkbox"
                checked={formData.is_active}
                onChange={e => handleChange("is_active", e.target.checked)}
              />
              {' '}Active
            </label>
          </div>
          <div className="integration-modal-actions">
            <button type="button" onClick={onClose} className="integration-modal-btn">
              Cancel
            </button>
            <button type="submit" className="integration-modal-btn integration-modal-btn-primary">
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
