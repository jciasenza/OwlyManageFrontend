import React, { useState, useEffect, useContext, useCallback } from "react";
import { Plus, Settings, Search, Shield, Wrench } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import customFetch from "../../../helpers/axios";
import { normalizeApiResponse } from "../../../helpers/apiUtils";
import "./AccessToolsPermissions.css";
import Combobox from "../../components/Combobox/Combobox";
import UserStatCard from "../../components/UserStatCard/UserStatCard";
import { UserContext } from "../../../UserContext";
import RoleToolPermissionModal from "./RoleToolPermissionModal/RoleToolPermissionModal";
import Button from "../../components/Button/Button";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import { useTranslation } from "react-i18next";

export default function AccessToolsPermissions() {
  const { t } = useTranslation('permissions');
  const [permissions, setPermissions] = useState([]);
  const [allPermissions, setAllPermissions] = useState([]); // Para estadísticas totales
  const [integrations, setIntegrations] = useState([]);
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || "");
  const [integrationFilter, setIntegrationFilter] = useState(searchParams.get('integration') || "all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const user = useContext(UserContext);
  const [isRtpModalOpen, setIsRtpModalOpen] = useState(false);
  const [selectedPermission, setSelectedPermission] = useState(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchPermissions = useCallback(async (searchQuery = "", integrationQuery = "all") => {
    try {
      setLoading(true);
      
      // Construir parámetros de query
      const params = new URLSearchParams();
      if (searchQuery && searchQuery.trim()) {
        params.append('search', searchQuery.trim());
      }
      if (integrationQuery && integrationQuery !== 'all') {
        // Filtrar por ID de integración
        params.append('integration', String(integrationQuery));
      }
      
      const queryString = params.toString();
      const url = `/api/auth/role-tool-permissions/${queryString ? `?${queryString}` : ''}`;
      
      const response = await customFetch.get(url, {
        headers: { Authorization: `Bearer ${user.access}` }
      });
      const normalized = normalizeApiResponse(response.data);
      setPermissions(normalized.results || []);
    } catch (error) {
      console.error("Failed to fetch permissions:", error);
      setError(t('page.error'));
      setPermissions([]);
    } finally {
      setLoading(false);
    }
  }, [user.access, t]);

  const fetchAllPermissions = useCallback(async () => {
    try {
      const response = await customFetch.get("/api/auth/role-tool-permissions/", {
        headers: { Authorization: `Bearer ${user.access}` }
      });
      const normalized = normalizeApiResponse(response.data);
      setAllPermissions(normalized.results || []);
    } catch (error) {
      console.error("Failed to fetch all permissions:", error);
      setAllPermissions([]);
    }
  }, [user.access]);

  const fetchIntegrations = useCallback(async () => {
    try {
      const response = await customFetch.get("/api/integrations/integration/dropdown/", {
        headers: { Authorization: `Bearer ${user.access}` }
      });
      const data = Array.isArray(response.data) ? response.data : (normalizeApiResponse(response.data).results || []);
      setIntegrations(data);
    } catch (error) {
      console.error("Failed to fetch integrations:", error);
      setIntegrations([]);
    }
  }, [user.access]);

  useEffect(() => {
    if (user && user.access) {
      // Leer parámetros de URL al cargar
      const searchParam = searchParams.get('search') || '';
      const integrationParam = searchParams.get('integration') || 'all';
      
      // Sincronizar estado con URL
      setSearchTerm(searchParam);
      setIntegrationFilter(integrationParam);
      
      // Cargar datos con filtros de URL
      fetchPermissions(searchParam, integrationParam);
      
      // Cargar todos los permisos para estadísticas (sin filtros)
      fetchAllPermissions();
      
      fetchIntegrations();
    }
  }, [user, searchParams, fetchPermissions, fetchAllPermissions, fetchIntegrations]);

  const handleDeletePermission = (permissionId) => {
    setPendingDeleteId(permissionId);
    setIsConfirmOpen(true);
  };

  const confirmDeletePermission = async () => {
    if (!pendingDeleteId) return;
    try {
      setDeleting(true);
      await customFetch.delete(`/api/auth/role-tool-permissions/${pendingDeleteId}/`, {
        headers: { Authorization: `Bearer ${user.access}` }
      });
      setPermissions(prev => prev.filter(p => p.id !== pendingDeleteId));
      setIsConfirmOpen(false);
      setPendingDeleteId(null);
    } catch (error) {
      console.error("Error deleting permission:", error);
    } finally {
      setDeleting(false);
    }
  };

  const handleSearchChange = (value) => {
    setSearchTerm(value);
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set('search', value);
    } else {
      newParams.delete('search');
    }
    setSearchParams(newParams);
    
    // Llamar al backend con los nuevos filtros
    fetchPermissions(value, integrationFilter);
  };

  const handleIntegrationFilterChange = (value) => {
    setIntegrationFilter(value);
    const newParams = new URLSearchParams(searchParams);
    if (value && value !== 'all') {
      newParams.set('integration', value);
    } else {
      newParams.delete('integration');
    }
    setSearchParams(newParams);
    
    // Llamar al backend con los nuevos filtros
    fetchPermissions(searchTerm, value);
  };

  // Los datos ya vienen filtrados del backend, no necesitamos filtrar aquí
  const filteredPermissions = permissions;

  // Generar opciones del dropdown de integración usando todas las integraciones disponibles
  const integrationOptions = [
    { value: "all", label: t('page.filterAllIntegrations') },
    ...integrations.map((integration) => ({
      value: integration.id ?? integration.value ?? integration.pk ?? integration.name,
      label: integration.display_name || integration.name || String(integration.id)
    }))
  ];

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="access-tools-root">
        <div className="flex justify-center items-center h-64">
          <div className="text-lg">{t('page.loading')}</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="access-tools-root">
        <div className="flex justify-center items-center h-64">
          <div className="text-lg text-red-600">{error}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="access-tools-root">
      {/* Page Header */}
      <div className="access-tools-header">
        <div>
          <h1 className="access-tools-title">{t('page.title')}</h1>
          <p className="access-tools-subtitle">
            {t('page.subtitle')}
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => {
            setSelectedPermission(null);
            setIsRtpModalOpen(true);
          }}
          leftIcon={<Plus size={16} />}
        >
          {t('page.buttonNew')}
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="access-tools-stats grid grid-cols-1 md:grid-cols-3 gap-4">
        <UserStatCard
          label={t('page.stats.totalPermissions')}
          value={allPermissions.length}
          Icon={Shield}
          iconColor="#039bff"
        />
        <UserStatCard
          label={t('page.stats.integrations')}
          value={new Set(allPermissions.map(p => p.integration_name)).size}
          Icon={Settings}
          iconColor="#15803d"
        />
        <UserStatCard
          label={t('page.stats.totalTools')}
          value={allPermissions.reduce((sum, p) => sum + (p.tools_count || 0), 0)}
          Icon={Wrench}
          iconColor="#f59e42"
        />
      </div>

      {/* Filters and Search */}
      <div className="access-tools-table-section">
        <div className="access-tools-table-header">
          <div className="text-2xl font-semibold leading-none tracking-tight">
            {t('page.sectionTitle')}
          </div>

          <div className="access-tools-searchbar">
            <div className="access-tools-searchbar-input-wrapper">
              <Search className="access-tools-searchbar-icon" size={16} />
              <input
                type="text"
                placeholder={t('page.searchPlaceholder')}
                value={searchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="access-tools-filter-select"
              />
            </div>

            <Combobox
              value={integrationFilter}
              onChange={handleIntegrationFilterChange}
              options={integrationOptions}
              buttonClass="access-tools-filter-select"
            />
          </div>
        </div>

        {/* Permissions Table */}
        <div className="card">
          <div className="card-content p-0">
            <div className="overflow-x-auto">
              <table className="access-tools-table">
                <thead className="table-horizontal-lines">
                  <tr>
                    <th>{t('page.table.name')}</th>
                    <th>{t('page.table.displayName')}</th>
                    <th>{t('page.table.integration')}</th>
                    <th>{t('page.table.tools')}</th>
                    <th>{t('page.table.created')}</th>
                    <th>{t('page.table.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPermissions.map((permission) => (
                    <tr
                      key={permission.id}
                      className="table-horizontal-lines"
                      style={{ borderColor: "var(--muted)" }}
                    >
                      <td>
                        <div className="flex items-center space-x-3">
                          <Shield size={16} className="text-blue-500" />
                          <span className="access-tools-permission-name">
                            {permission.name}
                          </span>
                        </div>
                      </td>

                      <td>
                        <span className="access-tools-display-name">
                          {permission.display_name || '-'}
                        </span>
                      </td>

                      <td>
                        <span className="badge filter-blue">
                          {permission.integration_name || '-'}
                        </span>
                      </td>

                      <td>
                        <div className="flex items-center space-x-2">
                          <Wrench size={14} className="text-gray-500" />
                          <span className="access-tools-tools-count">
                            {t('page.table.toolsCount', { count: permission.tools_count || 0 })}
                          </span>
                        </div>
                      </td>

                      <td>
                        <span className="access-tools-date">
                          {formatDate(permission.created)}
                        </span>
                      </td>

                      <td>
                        <div className="button-group-edit">
                          <button
                            onClick={() => {
                              setSelectedPermission(permission);
                              setIsRtpModalOpen(true);
                            }}
                            className="btn-edit"
                            title={t('page.actions.editTitle')}
                          >
                            <svg
                              className="icon-pencil"
                              xmlns="http://www.w3.org/2000/svg"
                              fill="none"
                              viewBox="0 0 24 24"
                              strokeWidth="1.5"
                              stroke="currentColor"
                              aria-hidden="true"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M16.862 3.487a2.25 2.25 0 113.182 3.182L7.5 19.313 3 21l1.687-4.5L16.862 3.487z"
                              />
                            </svg>
                          </button>
                          <button
                            onClick={() => handleDeletePermission(permission.id)}
                            className="btn-delete"
                            title={t('page.actions.deleteTitle')}
                          >
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {filteredPermissions.length === 0 && (
        <div className="text-center py-8">
          <Shield size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {t('page.emptyTitle')}
          </h3>
          <p className="text-gray-600">
            {t('page.emptyDesc')}
          </p>
        </div>
      )}

      {/* Create/Edit Modal */}
      <RoleToolPermissionModal
        isOpen={isRtpModalOpen}
        onClose={() => setIsRtpModalOpen(false)}
        permission={selectedPermission}
        integrations={integrations}
        onSaved={() => {
          // Refresh data after create/update
          fetchPermissions(searchTerm, integrationFilter);
          fetchAllPermissions();
          setSelectedPermission(null);
        }}
        onDeleted={(deletedId) => {
          setPermissions((prev) => prev.filter((p) => p.id !== deletedId));
          fetchAllPermissions();
          setSelectedPermission(null);
        }}
      />

      {/* Confirm Delete Modal */}
      <ConfirmModal
        isOpen={isConfirmOpen}
        title={t('page.confirm.deleteTitle')}
        message={t('page.confirm.deleteMessage')}
        confirmText={t('page.confirm.confirm')}
        cancelText={t('page.confirm.cancel')}
        onConfirm={confirmDeletePermission}
        onCancel={() => {
          if (deleting) return;
          setIsConfirmOpen(false);
          setPendingDeleteId(null);
        }}
        loading={deleting}
      />
    </div>
  );
}
