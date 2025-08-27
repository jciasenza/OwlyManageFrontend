import React, { useState, useEffect, useContext, useCallback } from "react";
import { Plus } from "lucide-react";
import UserModal from "./UserModal/UserModal";
import customFetch from "../../../helpers/axios";
import { normalizeApiResponse } from "../../../helpers/apiUtils";
import "./UserManagement.css";
import { Search, Users, Shield, User, ChevronLeft, ChevronRight } from "lucide-react";
import Combobox from "../../components/Combobox/Combobox";
import UserStatCard from "../../components/UserStatCard/UserStatCard";
import "../../components/UserStatCard/UserStatCard.css";
import { UserContext } from "../../../UserContext";
import Button from "../../components/Button/Button";
import { useTranslation } from "react-i18next";

const roleConfig = {
  admin: { color: "hsl(262, 83%, 58%)", icon: Shield },
  student: { color: "hsl(48, 96%, 53%)", icon: User },
};

export default function UserManagement() {
  const { t } = useTranslation('userManagement');
  const [users, setUsers] = useState([]);
  const [levelOptions, setLevelOptions] = useState([]);
  const [creditLimits, setcreditLimits] = useState({});
  const user = useContext(UserContext);
  const [pagination, setPagination] = useState({ count: 0, next: null, previous: null });
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [staffFilter, setStaffFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [canonicalPageSize, setCanonicalPageSize] = useState(0);
  const [maxSeenPageSize, setMaxSeenPageSize] = useState(0);
  const [statsCounts, setStatsCounts] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    admin: 0,
    student: 0,
  });
  // Fetch helpers defined at component scope so they can be used in handlers and effects
  const fetchUsers = useCallback(async (url) => {
    try {
      let targetUrl = url;
      if (!targetUrl) {
        const base = "/api/users/";
        const params = new URLSearchParams();
        params.set("page", String(page));
        if (searchTerm) params.set("search", searchTerm);
        if (staffFilter !== "all") params.set("is_staff", staffFilter === "admin" ? "true" : "false");
        if (statusFilter !== "all") params.set("is_active", statusFilter === "active" ? "true" : "false");
        const qs = params.toString();
        targetUrl = qs ? `${base}?${qs}` : base;
      }
      const response = await customFetch.get(targetUrl);
      const normalized = normalizeApiResponse(response.data);
      setUsers(normalized.results);
      setPagination({
        count: normalized.count || 0,
        next: normalized.next || null,
        previous: normalized.previous || null,
      });
      // Capture canonical and max seen page sizes
      const len = normalized.results?.length || 0;
      if (len > 0) {
        if (normalized.next && canonicalPageSize !== len) {
          setCanonicalPageSize(len);
        } else if (!normalized.previous && canonicalPageSize === 0 && len > 0) {
          setCanonicalPageSize(len);
        }
        if (len > maxSeenPageSize) setMaxSeenPageSize(len);
      }
    } catch (error) {
      console.error("Failed to fetch users:", error);
      setUsers([]);
      setPagination({ count: 0, next: null, previous: null });
    }
  }, [page, searchTerm, staffFilter, statusFilter, canonicalPageSize, maxSeenPageSize]);

  const fetchLevelsAndcreditLimits = useCallback(async () => {
    try {
      const res = await customFetch.get(
        "/api/levels/",
        user && user.access
          ? { headers: { Authorization: `Bearer ${user.access}` } }
          : {}
      );
      const normalized = normalizeApiResponse(res.data);
      const data = normalized.results || [];

      const levels = data.map((level) => ({
        value: level.id,
        label: level.name,
      }));
      setLevelOptions(levels);

      const limits = {};
      data.forEach((level) => {
        limits[level.id] = level.credit_limit;
      });
      setcreditLimits(limits);
    } catch (error) {
      setLevelOptions([]);
      setcreditLimits({});
    }
  }, [user]);

  // Fetch global counts across ALL pages (no filters)
  const fetchUserStatsCounts = useCallback(async () => {
    try {
      const [allRes, activeRes, inactiveRes, adminRes, studentRes] = await Promise.all([
        customFetch.get(`/api/users/`),
        customFetch.get(`/api/users/?is_active=true`),
        customFetch.get(`/api/users/?is_active=false`),
        customFetch.get(`/api/users/?is_staff=true`),
        customFetch.get(`/api/users/?is_staff=false`),
      ]);
      const all = normalizeApiResponse(allRes.data);
      const act = normalizeApiResponse(activeRes.data);
      const inact = normalizeApiResponse(inactiveRes.data);
      const adm = normalizeApiResponse(adminRes.data);
      const stud = normalizeApiResponse(studentRes.data);
      setStatsCounts({
        total: all.count || (all.results?.length || 0),
        active: act.count || (act.results?.filter(u => u.is_active).length || 0),
        inactive: inact.count || (inact.results?.filter(u => !u.is_active).length || 0),
        admin: adm.count || (adm.results?.filter(u => u.is_staff).length || 0),
        student: stud.count || (stud.results?.filter(u => !u.is_staff).length || 0),
      });
    } catch (e) {
      // Keep zeros on error
      console.error('Failed to fetch user stats counts', e);
    }
  }, []);

  useEffect(() => {
    const initializeData = async () => {
      if (user && user.access) {
        await fetchLevelsAndcreditLimits();
        await fetchUsers();
        fetchUserStatsCounts();
      }
    };
    initializeData();
  }, [user, fetchLevelsAndcreditLimits, fetchUsers, fetchUserStatsCounts]);

  // Refetch when filters or page change (server-side filtering across ALL users)
  useEffect(() => {
    if (user && user.access) {
      fetchUsers();
    }
  }, [fetchUsers, user]);

  // Cambia el estado activo/inactivo de un usuario
  const handleToggleActive = async (userId, currentActive) => {
    try {
      const url = `/api/users/${userId}/`;
      const response = await customFetch.patch(url, {
        is_active: !currentActive,
      });
      const normalized = normalizeApiResponse(response.data);
      setUsers((prevUsers) =>
        prevUsers.map((u) => (u.id === userId ? normalized.results[0] : u))
      );
    } catch (error) {
      console.error("Error al actualizar usuario:", error);
    }
  };

  // Server-side filtering is applied via query params; no client-side filtering here

  // Reset to first page when filters/search change
  useEffect(() => {
    setPage(1);
    setCanonicalPageSize(0);
    setMaxSeenPageSize(0);
  }, [searchTerm, staffFilter, statusFilter]);

  // Server-side pagination: compute indices without relying on a global pageSize
  let startIndex = 0;
  let endIndex = 0;
  if (users.length > 0) {
    if (pagination.next) {
      // Not last page: assume consistent size with current page
      startIndex = (page - 1) * users.length + 1;
    } else {
      // Last page: derive from total count and current page length
      startIndex = (pagination.count || 0) - users.length + 1;
    }
    endIndex = startIndex + users.length - 1;
  }
  const divisor = canonicalPageSize || maxSeenPageSize || (users.length || 1);
  const totalPages = Math.max(1, Math.ceil((pagination.count || 0) / divisor));
  const visibleUsers = users;
  // Detect Safari (exclude Chrome on iOS and Android)
  const isSafari = typeof navigator !== 'undefined' && /safari/i.test(navigator.userAgent) && !/chrome|android/i.test(navigator.userAgent);

  const getRoleInfo = (role) => roleConfig[role] || roleConfig.student;
  const getRoleLabel = (role) => (role === 'admin' ? t('modal.options.role.admin') : t('modal.options.role.student'));

  const handleEditUser = (user) => {
    setSelectedUser(user);
    setIsUserModalOpen(true);
  };

  // PATCH: Editar usuario existente
  const handleSaveUser = async (userData) => {
    if (selectedUser) {
      try {
        const url = `/api/users/${selectedUser.id}/`;
        const response = await customFetch.patch(url, userData);
        const normalized = normalizeApiResponse(response.data);
        setUsers((prev) =>
          prev.map((u) =>
            u.id === selectedUser.id ? normalized.results[0] : u
          )
        );
        // refresh global counters
        fetchUserStatsCounts();
      } catch (error) {
        console.error("Error actualizando usuario:", error);
        console.error("Error details:", error.response?.data);
        console.error("Error status:", error.response?.status);
        console.error("Error headers:", error.response?.headers);
      }
    } else {
      try {
        const response = await customFetch.post("/api/users/", userData);
        const normalized = normalizeApiResponse(response.data);
        setUsers((prev) => [...prev, normalized.results[0]]);
        // refresh global counters
        fetchUserStatsCounts();
      } catch (error) {
        console.error("Error creando usuario:", error);
        console.error("Error details:", error.response?.data);
        console.error("Error status:", error.response?.status);
        console.error("Error headers:", error.response?.headers);
      }
    }
  };

  // DELETE: Eliminar usuario
  const handleDeleteUser = async (userId) => {
    try {
      const url = `/api/users/${userId}/`;
      await customFetch.delete(url);
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      // refresh global counters
      fetchUserStatsCounts();
    } catch (error) {
      console.error("Error eliminando usuario:", error);
    }
  };

  return (
    <div className="user-mgmt-root">
      {/* Page Header */}
      <div className="user-mgmt-header">
        <div>
          <h1 className="user-mgmt-title">{t('header.title')}</h1>
          <p className="user-mgmt-subtitle">
            {t('header.subtitle')}
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => {
            setSelectedUser(null);
            setIsUserModalOpen(true);
          }}
          leftIcon={<Plus size={16} />}
        >
          {t('header.newUser')}
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="user-mgmt-stats grid grid-cols-1 md:grid-cols-4 gap-4">
        <UserStatCard
          label={t('stats.total')}
          value={statsCounts.total}
          Icon={Users}
          iconColor="#039bff"
        />
        <UserStatCard
          label={t('stats.active')}
          value={statsCounts.active}
          Icon={Users}
          iconColor="#15803d"
        />
        <UserStatCard
          label={t('stats.inactive')}
          value={statsCounts.inactive}
          Icon={Users}
          iconColor="#b91c1c"
        />
        <UserStatCard
          label={t('stats.admins')}
          value={statsCounts.admin}
          Icon={Shield}
          iconColor="#6366f1"
        />
        <UserStatCard
          label={t('stats.students')}
          value={statsCounts.student}
          Icon={User}
          iconColor="#f59e42"
        />
      </div>

      {/* Filtros y buscador */}
      <div className="user-mgmt-table-section">
        <div className="user-mgmt-table-header">
          <div className="text-2xl font-semibold leading-none tracking-tight">
            {t('header.title')}
          </div>

          <div className="user-mgmt-searchbar">
            <div className="user-mgmt-searchbar-input-wrapper">
              <Search className="user-mgmt-searchbar-icon" size={16} />
              <input
                type="text"
                placeholder={t('filters.searchPlaceholder')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="user-mgmt-filter-select pl-10"
              />
            </div>

            <Combobox
              value={staffFilter}
              onChange={setStaffFilter}
              options={[
                { value: "all", label: t('filters.roles.all') },
                { value: "admin", label: t('filters.roles.admin') },
                { value: "student", label: t('filters.roles.student') },
              ]}
              buttonClass="user-mgmt-filter-select"
            />

            <Combobox
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: "all", label: t('filters.status.all') },
                { value: "active", label: t('filters.status.active') },
                { value: "inactive", label: t('filters.status.inactive') },
              ]}
              buttonClass="user-mgmt-filter-select"
            />
          </div>
        </div>

        {/* Users Table */}
        <div className="card">
          <div className="card-content p-0">
            <div className="overflow-x-auto">
              <table className="user-table">
                <thead className="table-horizontal-lines">
                  <tr>
                    <th>{t('table.headers.user')}</th>
                    <th>{t('table.headers.role')}</th>
                    <th>{t('table.headers.level')}</th>
                    <th>{t('table.headers.creditLimit')}</th>
                    <th>{t('table.headers.state')}</th>
                    <th>{t('table.headers.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleUsers.map((user, index) => {
                    const roleKey = user.is_staff ? "admin" : "student";
                    const roleInfo = getRoleInfo(roleKey);
                    const Icon = roleInfo.icon;
                    const levelName =
                      levelOptions.find((opt) => opt.value === user.level)
                        ?.label || user.level;
                    return (
                      <tr
                        key={user.id}
                        className="table-horizontal-lines row-border-muted"
                      >
                        <td>
                          <div className="flex items-center space-x-3">
                            <div className="owly-sidebar-avatar">
                              <span className="text-white font-medium">
                                {user.name.charAt(0)}
                              </span>
                            </div>
                            <div>
                              <p className="owly-user-management-name">
                                {user.name}
                              </p>
                              <p className="owly-user-management-email">
                                {user.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td>
                          <div className="flex items-center space-x-2">
                            <Icon size={16} style={{ color: roleInfo.color }} />
                            <span
                              className="badge"
                              style={{
                                backgroundColor: isSafari ? 'transparent' : `${roleInfo.color}20`,
                                color: roleInfo.color,
                                WebkitTextFillColor: roleInfo.color,
                              }}
                            >
                              {getRoleLabel(roleKey)}
                            </span>
                          </div>
                        </td>

                        <td className="user-mgmt-table-level">
                          <span
                            className={`badge ${
                              (user.level === 1 || user.level === "1")
                                ? "filter-blue"
                                : (user.level === 2 || user.level === "2")
                                ? "filter-green"
                                : (user.level === 3 || user.level === "3")
                                ? "filter-yellow"
                                : (user.level === 4 || user.level === "4")
                                ? "filter-purple"
                                : "filter-blue"
                            }`}
                          >
                            {levelName}
                          </span>
                        </td>

                        <td>
                          <span className="th-waffle-flags">
                            {(() => {
                              // Normalizar el acceso: intentar tanto número como string
                              const creditLimit =
                                creditLimits[user.level] ||
                                creditLimits[String(user.level)];
                              return creditLimit?.toLocaleString() || 0;
                            })()} {" "}
                            {t('table.perDay')}
                          </span>
                        </td>

                        <td>
                          <button
                            className={`user-mgmt-table-status ${
                              user.is_active ? "active" : "inactive"
                            }`}
                            title={user.is_active ? t('table.deactivateTitle') : t('table.activateTitle')}
                            onClick={() =>
                              handleToggleActive(user.id, user.is_active)
                            }
                          >
                            {user.is_active ? t('table.active') : t('table.inactive')}
                          </button>
                        </td>
                        <td>
                          <div className="button-group-edit">
                            <button
                              onClick={() => handleEditUser(user)}
                              className="btn-edit"
                              title={t('table.editTitle')}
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
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Pagination */}
              {visibleUsers.length > 0 && (
                <div className="user-mgmt-pagination">
                  <div className="user-mgmt-pagination-summary">
                    {t('pagination.summary', { start: (visibleUsers.length === 0 ? 0 : startIndex), end: endIndex, total: (pagination.count || visibleUsers.length) })}
                  </div>
                  <div className="user-mgmt-pagination-controls">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={async () => {
                        if (pagination.previous) {
                          await fetchUsers(pagination.previous);
                          setPage(p => Math.max(1, p - 1));
                        }
                      }}
                      disabled={page === 1 || !pagination.previous}
                      leftIcon={<ChevronLeft size={16} />}
                    />
                    <div className="user-mgmt-pagination-status">
                      {t('pagination.pageStatus', { page, totalPages })}
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={async () => {
                        if (pagination.next) {
                          await fetchUsers(pagination.next);
                          setPage(p => Math.min(totalPages, p + 1));
                        }
                      }}
                      disabled={page === totalPages || !pagination.next}
                      leftIcon={<ChevronRight size={16} />}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {visibleUsers.length === 0 && (
        <div className="text-center py-8">
          <Users size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {t('empty.title')}
          </h3>
          <p className="text-gray-600">
            {t('empty.subtitle')}
          </p>
        </div>
      )}

      {/* User Modal */}
      <UserModal
        isOpen={isUserModalOpen}
        onDelete={handleDeleteUser}
        onClose={() => {
          setIsUserModalOpen(false);
          setSelectedUser(null);
        }}
        user={selectedUser}
        onSave={handleSaveUser}
        users={users}
        creditLimits={creditLimits}
        levelOptions={levelOptions} // Pasar levelOptions como prop
      />
    </div>
  );
}
