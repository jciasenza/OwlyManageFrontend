import React, { useState, useEffect, useContext } from "react";
import { Plus } from "lucide-react";
import UserModal from "../../components/userModal/UserModal";
import customFetch from "../../../helpers/axios";
import { normalizeApiResponse } from "../../../helpers/apiUtils";
import "./UserManagement.css";
import { Search, Users, Shield, User, ChevronLeft, ChevronRight } from "lucide-react";
import Combobox from "../../components/Combobox/Combobox";
import UserStatCard from "../../components/UserStatCard/UserStatCard";
import "../../components/UserStatCard/UserStatCard.css";
import { UserContext } from "../../../UserContext";
import Button from "../../components/Button/Button";

const roleConfig = {
  admin: { label: "Administrator", color: "hsl(262, 83%, 58%)", icon: Shield },
  student: { label: "Student", color: "hsl(48, 96%, 53%)", icon: User },
};

export default function UserManagement() {
  const ITEMS_PER_PAGE = 10;
  const [users, setUsers] = useState([]);
  const [levelOptions, setLevelOptions] = useState([]);
  const [tokenLimits, setTokenLimits] = useState({});
  const user = useContext(UserContext);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await customFetch.get("/api/users/");
        const normalized = normalizeApiResponse(response.data);
        setUsers(normalized.results);
      } catch (error) {
        console.error("Failed to fetch users:", error);
        setUsers([]);
      }
    };

    const fetchLevelsAndTokenLimits = async () => {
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
          limits[level.id] = level.token_limit;
        });
        setTokenLimits(limits);
      } catch (error) {
        setLevelOptions([]);
        setTokenLimits({});
      }
    };

    const initializeData = async () => {
      if (user && user.access) {
        await fetchUsers();
        await fetchLevelsAndTokenLimits();
      }
    };

    initializeData();
  }, [user]);

  const [searchTerm, setSearchTerm] = useState("");
  const [staffFilter, setStaffFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [page, setPage] = useState(1);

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

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      !searchTerm ||
      (user.name &&
        user.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (user.email &&
        user.email.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStaff =
      staffFilter === "all" ||
      (staffFilter === "admin" && user.is_staff) ||
      (staffFilter === "student" && !user.is_staff);
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && user.is_active) ||
      (statusFilter === "inactive" && !user.is_active);

    return matchesSearch && matchesStaff && matchesStatus;
  });

  // Reset to first page when filters/search change
  useEffect(() => {
    setPage(1);
  }, [searchTerm, staffFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / ITEMS_PER_PAGE));
  const startIndex = (page - 1) * ITEMS_PER_PAGE;
  const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, filteredUsers.length);
  const visibleUsers = filteredUsers.slice(startIndex, endIndex);

  const getRoleInfo = (role) => roleConfig[role] || roleConfig.student;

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
    } catch (error) {
      console.error("Error eliminando usuario:", error);
    }
  };

  return (
    <div className="user-mgmt-root">
      {/* Page Header */}
      <div className="user-mgmt-header">
        <div>
          <h1 className="user-mgmt-title">User Management</h1>
          <p className="user-mgmt-subtitle">
            Manage users, roles, and token limits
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
          New User
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="user-mgmt-stats grid grid-cols-1 md:grid-cols-4 gap-4">
        <UserStatCard
          label="Total Users"
          value={users.length}
          Icon={Users}
          iconColor="#039bff"
        />
        <UserStatCard
          label="Active Users"
          value={users.filter((u) => u.is_active).length}
          Icon={Users}
          iconColor="#15803d"
        />
        <UserStatCard
          label="Inactive Users"
          value={users.filter((u) => !u.is_active).length}
          Icon={Users}
          iconColor="#b91c1c"
        />
        <UserStatCard
          label="Administrators"
          value={users.filter((u) => u.is_staff).length}
          Icon={Shield}
          iconColor="#6366f1"
        />
        <UserStatCard
          label="Students"
          value={users.filter((u) => !u.is_staff).length}
          Icon={User}
          iconColor="#f59e42"
        />
      </div>

      {/* Filtros y buscador */}
      <div className="user-mgmt-table-section">
        <div className="user-mgmt-table-header">
          <div className="text-2xl font-semibold leading-none tracking-tight">
            Users
          </div>

          <div className="user-mgmt-searchbar">
            <div className="user-mgmt-searchbar-input-wrapper">
              <Search className="user-mgmt-searchbar-icon" size={16} />
              <input
                type="text"
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="user-mgmt-filter-select pl-10"
              />
            </div>

            <Combobox
              value={staffFilter}
              onChange={setStaffFilter}
              options={[
                { value: "all", label: "All Roles" },
                { value: "admin", label: "Administrators" },
                { value: "student", label: "Students" },
              ]}
              buttonClass="user-mgmt-filter-select"
            />

            <Combobox
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: "all", label: "All states" },
                { value: "active", label: "Active" },
                { value: "inactive", label: "Inactive" },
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
                    <th>User</th>
                    <th>Role</th>
                    <th>Level</th>
                    <th>Token Limit</th>
                    <th>State</th>
                    <th>Actions</th>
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
                        className="table-horizontal-lines"
                        style={{
                          borderColor: "var(--muted)",
                        }}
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
                                backgroundColor: `${roleInfo.color}20`,
                                color: roleInfo.color,
                              }}
                            >
                              {roleInfo.label}
                            </span>
                          </div>
                        </td>

                        <td className="user-mgmt-table-level">
                          <span
                            className={`badge ${
                              user.level === 1 || user.level === "1"
                                ? "filter-blue"
                                : user.level === 2 || user.level === "2"
                                ? "filter-green"
                                : user.level === 3 || user.level === "3"
                                ? "filter-yellow"
                                : user.level === 4 || user.level === "4"
                                ? "filter-purple"
                                : "filter-blue"
                            }`}
                            style={{ fontWeight: 600 }}
                          >
                            {levelName}
                          </span>
                        </td>

                        <td>
                          <span className="th-waffle-flags">
                            {(() => {
                              // Normalizar el acceso: intentar tanto número como string
                              const tokenLimit =
                                tokenLimits[user.level] ||
                                tokenLimits[String(user.level)];
                              return tokenLimit?.toLocaleString() || 0;
                            })()} {" "}
                            / mes
                          </span>
                        </td>

                        <td>
                          <button
                            className={`user-mgmt-table-status ${
                              user.is_active ? "active" : "inactive"
                            }`}
                            title={user.is_active ? "Desactivar" : "Activar"}
                            onClick={() =>
                              handleToggleActive(user.id, user.is_active)
                            }
                            style={{ position: "relative" }}
                          >
                            {user.is_active ? "Activo" : "Inactivo"}
                          </button>
                        </td>
                        <td>
                          <div className="button-group-edit">
                            <button
                              onClick={() => handleEditUser(user)}
                              className="btn-edit"
                              title="Editar usuario"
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
              {filteredUsers.length > 0 && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '1rem 0',
                  marginTop: '1rem',
                  borderTop: '1px solid var(--border)'
                }}>
                  <div style={{ color: 'var(--muted-foreground)', fontSize: '0.875rem' }}>
                    Showing {filteredUsers.length === 0 ? 0 : startIndex + 1} to {endIndex} of {filteredUsers.length} entries
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page === 1}
                      leftIcon={<ChevronLeft size={16} />}
                    />
                    <div style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      padding: '0 1rem',
                      color: 'var(--foreground)',
                      fontWeight: '500'
                    }}>
                      Page {page} of {totalPages}
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                      leftIcon={<ChevronRight size={16} />}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {filteredUsers.length === 0 && (
        <div className="text-center py-8">
          <Users size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No se encontraron usuarios
          </h3>
          <p className="text-gray-600">
            Intenta ajustar los filtros de búsqueda o añade nuevos usuarios.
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
        tokenLimits={tokenLimits}
        levelOptions={levelOptions} // Pasar levelOptions como prop
      />
    </div>
  );
}
