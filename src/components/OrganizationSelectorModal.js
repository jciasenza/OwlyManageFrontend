import React, { useState, useEffect } from 'react';
import './OrganizationSelectorModal.css';

const OrganizationSelectorModal = ({ isOpen, onClose, onSelectOrganization, useProd = true }) => {
  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchOrganizations = async () => {
      setLoading(true);
      setError('');
      
      try {
        const baseUrl = useProd
          ? process.env.REACT_APP_BASE_URL_PROD || 'https://backend.owly.aulasneo.com'
          : process.env.REACT_APP_BASE_URL_DEV || 'http://127.0.0.1:8005';
        
        const response = await fetch(`${baseUrl}/api/organizations/organization/`);
        
        if (!response.ok) {
          throw new Error(`Error ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        // Filtrar solo organizaciones activas
        const activeOrgs = (data.results || []).filter(org => org.is_active);
        setOrganizations(activeOrgs);
        
      } catch (err) {
        console.error('Error fetching organizations:', err);
        setError('Error loading organizations. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    if (isOpen) {
      fetchOrganizations();
    }
  }, [isOpen, useProd]);

  const handleSelectOrganization = (organization) => {
    onSelectOrganization(organization);
    onClose();
  };

  const handleRetry = async () => {
    setLoading(true);
    setError('');
    
    try {
      const baseUrl = useProd
        ? process.env.REACT_APP_BASE_URL_PROD || 'https://backend.owly.aulasneo.com'
        : process.env.REACT_APP_BASE_URL_DEV || 'http://127.0.0.1:8005';
      
      const response = await fetch(`${baseUrl}/api/organizations/organization/`);
      
      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      // Filtrar solo organizaciones activas
      const activeOrgs = (data.results || []).filter(org => org.is_active);
      setOrganizations(activeOrgs);
      
    } catch (err) {
      console.error('Error fetching organizations:', err);
      setError('Error loading organizations. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Select Organization</h3>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        
        <div className="modal-body">
          {loading && (
            <div className="loading-state">
              <div className="spinner"></div>
              <p>Loading organizations...</p>
            </div>
          )}
          
          {error && (
            <div className="error-state">
              <p className="error-message">{error}</p>
              <button onClick={handleRetry} className="retry-button">
                Try Again
              </button>
            </div>
          )}
          
          {!loading && !error && organizations.length === 0 && (
            <div className="empty-state">
              <p>No OpenEdX organizations available.</p>
            </div>
          )}
          
          {!loading && !error && organizations.length > 0 && (
            <div className="organizations-list">
              <p className="instructions">Choose an organization to login with:</p>
              {organizations.map((org) => (
                <button
                  key={org.id}
                  className="organization-item"
                  onClick={() => handleSelectOrganization(org)}
                >
                  <div className="org-info">
                    <h4>{org.name}</h4>
                    <p className="org-slug">{org.slug}</p>
                    <p className="org-description">{org.description || 'No description available'}</p>
                  </div>
                  <div className="org-arrow">→</div>
                </button>
              ))}
            </div>
          )}
        </div>
        
        <div className="modal-footer">
          <button onClick={onClose} className="cancel-button">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrganizationSelectorModal;
