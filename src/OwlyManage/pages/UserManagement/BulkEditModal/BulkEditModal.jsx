import React, { useState, useEffect } from 'react';
import { X, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button/Button';
import Combobox from '../../../components/Combobox/Combobox';
import './BulkEditModal.css';

const BulkEditModal = ({ 
  isOpen, 
  onClose, 
  onSave, 
  selectedCount, 
  roleOptions = [] 
}) => {
  const { t } = useTranslation('userManagement');
  const [formData, setFormData] = useState({
    role_id: '',
    is_active: ''
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) {
      // Reset form when modal closes
      setFormData({
        role_id: '',
        is_active: ''
      });
      setErrors({});
    }
  }, [isOpen]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: null
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setLoading(true);
    
    try {
      // Build field_updates object with only non-empty values
      const fieldUpdates = {};
      
      if (formData.role_id !== '') {
        fieldUpdates.role_id = parseInt(formData.role_id);
      }
      
      if (formData.is_active !== '') {
        fieldUpdates.is_active = formData.is_active === 'true';
      }
      
      // Only proceed if there are fields to update
      if (Object.keys(fieldUpdates).length === 0) {
        setErrors({ general: 'Please select at least one field to update' });
        return;
      }
      
      await onSave(fieldUpdates);
    } catch (error) {
      setErrors({ general: error.message || 'An error occurred while updating users' });
    } finally {
      setLoading(false);
    }
  };


  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-container bulk-edit-modal">
        <div className="modal-header">
          <h2 className="modal-title">
            Bulk Edit Users ({selectedCount} selected)
          </h2>
          <button
            onClick={onClose}
            className="modal-close-button"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          {errors.general && (
            <div className="error-message mb-4">
              {errors.general}
            </div>
          )}

          <div className="form-section">
            <p className="text-sm text-gray-600 mb-4">
              Only fill in the fields you want to update. Empty fields will be ignored.
            </p>

            {/* Role */}
            <div className="form-group">
              <label className="form-label">
                Role
              </label>
              <Combobox
                value={formData.role_id}
                onChange={(value) => handleInputChange('role_id', value)}
                options={[
                  { value: '', label: 'No change' },
                  ...roleOptions
                ]}
                placeholder="Select role..."
                buttonClass="form-input"
              />
            </div>

            {/* Is Active */}
            <div className="form-group">
              <label className="form-label">
                Active Status
              </label>
              <Combobox
                value={formData.is_active}
                onChange={(value) => handleInputChange('is_active', value)}
                options={[
                  { value: '', label: 'No change' },
                  { value: 'true', label: 'Active' },
                  { value: 'false', label: 'Inactive' }
                ]}
                placeholder="Select status..."
                buttonClass="form-input"
              />
            </div>
          </div>

          <div className="modal-footer">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={loading}
              leftIcon={<Save size={16} />}
            >
              {loading ? 'Updating...' : `Update ${selectedCount} Users`}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BulkEditModal;
