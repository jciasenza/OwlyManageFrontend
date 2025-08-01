import React, { useState, useEffect } from "react";
import { Plus } from "lucide-react";
import UserModal from "../../components/userModal/UserModal";
import "./UserManagement.css";
import {
  Search,
  Users,
  Shield,
  GraduationCap,
  BookOpen,
  User,
} from "lucide-react";
import Combobox from "../../components/Combobox/Combobox";
import UserStatCard from "../../components/UserStatCard/UserStatCard";
import "../../components/UserStatCard/UserStatCard.css";

const roleConfig = {
  admin: { label: "Administrator", color: "hsl(0, 62%, 50%)", icon: Shield },
  course_creator: {
    label: "Course Creator",
    color: "hsl(262, 83%, 58%)",
    icon: BookOpen,
  },
  teacher: {
    label: "Teacher",
    color: "hsl(221, 83%, 53%)",
    icon: GraduationCap,
  },
  teacher_assistant: {
    label: "Teaching Assistant",
    color: "hsl(142, 76%, 36%)",
    icon: Users,
  },
  student: { label: "Student", color: "hsl(48, 96%, 53%)", icon: User },
};

export default function UserManagement({ user }) {
  const [users, setUsers] = useState([]);
console.log(users);
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await fetch(`${process.env.REACT_APP_BASE_URL_PROD}/api/users/`, {
          headers: {
            Authorization: `Bearer ${user.access}`,
            'Content-Type': 'application/json',
          },
        });
        if (!response.ok) throw new Error('Error fetching users');
        const data = await response.json();
        setUsers(data);
      } catch (error) {
        console.error('Failed to fetch users:', error);
      }
    };
    if (user && user.access) fetchUsers();
  }, [user]);

  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  // Cambia el estado activo/inactivo de un usuario
  const handleToggleActive = async (userId, currentActive) => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BASE_URL_PROD}/api/users/`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${user.access}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ is_active: !currentActive }),
      });
      if (!response.ok) throw new Error('Error actualizando usuario');
      // Actualiza el usuario en el estado local
      setUsers(prevUsers =>
        prevUsers.map(u =>
          u.id === userId ? { ...u, is_active: !currentActive } : u
        )
      );
    } catch (error) {
      console.error('Error al actualizar usuario:', error);
    }
  };

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      !searchTerm ||
      (user.name && user.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (user.email && user.email.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesRole = roleFilter === "all" || user.role === roleFilter;
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && user.is_active) ||
      (statusFilter === "inactive" && !user.is_active);

    return matchesSearch && matchesRole && matchesStatus;
  });

  const getRoleInfo = (role) => roleConfig[role] || roleConfig.student;

  const handleEditUser = (user) => {
    setSelectedUser(user);
    setIsUserModalOpen(true);
  };

  // const handleCreateUser = () => {
  //   setSelectedUser(null);
  //   setIsUserModalOpen(true);
  // };

  // PATCH: Editar usuario existente
  const handleSaveUser = async (userData) => {
    if (selectedUser) {
      // PATCH (editar)
      try {
        const response = await fetch(
          `${process.env.REACT_APP_BASE_URL_PROD}/api/users/${selectedUser.id}/`,
          {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${user.access}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(userData),
          }
        );
        if (!response.ok) throw new Error("Error actualizando usuario");
        const updatedUser = await response.json();
        setUsers((prev) =>
          prev.map((u) => (u.id === selectedUser.id ? updatedUser : u))
        );
      } catch (error) {
        console.error("Error guardando usuario:", error);
      }
    } else {
      // POST (crear)
      try {
        const response = await fetch(
          `${process.env.REACT_APP_BASE_URL_PROD}/api/users/`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${user.access}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ ...userData, password: userData.password }),
          }
        );
        if (!response.ok) throw new Error("Error creando usuario");
        const newUser = await response.json();
        setUsers((prev) => [...prev, newUser]);
      } catch (error) {
        console.error("Error creando usuario:", error);
      }
    }
  };

  // DELETE: Eliminar usuario
  const handleDeleteUser = async (userId) => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_BASE_URL_PROD}/api/users/${userId}/`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${user.access}`,
            "Content-Type": "application/json",
          },
        }
      );
      if (!response.ok) throw new Error("Error eliminando usuario");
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
        <button
          className="user-mgmt-action-btn user-mgmt-action-btn-primary"
          onClick={() => {
            setSelectedUser(null);
            setIsUserModalOpen(true);
          }}
        >
          <Plus size={16} />
          <span>New User</span>
        </button>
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
          label="Admins"
          value={users.filter((u) => u.role === "admin").length}
          Icon={Shield}
          iconColor="#6366f1"
        />
        <UserStatCard
          label="Students"
          value={users.filter((u) => u.role === "student").length}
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
              value={roleFilter}
              onChange={setRoleFilter}
              options={[
                { value: "all", label: "All Roles" },
                { value: "admin", label: "Administrators" },
                { value: "course_creator", label: "Course Creators" },
                { value: "teacher", label: "Teachers" },
                { value: "teacher_assistant", label: "Assistants" },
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
                    <th className="th-waffle-flags">User</th>
                    <th className="th-waffle-flags">Role</th>
                    <th className="th-waffle-flags">Token Limit</th>
                    <th className="th-waffle-flags">Flags</th>
                    <th className="th-waffle-flags">Status</th>
                    <th className="th-waffle-flags">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user, index) => {
                    const roleInfo = getRoleInfo(user.role);
                    const Icon = roleInfo.icon;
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

                        <td>
                          <span className="th-waffle-flags">
                            {user.tokenLimit?.toLocaleString() || 1000} / mes
                          </span>
                        </td>

                        <td>
                          <div className="owlywaffle-flags">
                            {user.waffleFlags && user.waffleFlags.length > 0 ? (
                              user.waffleFlags.map((flag) => (
                                <span
                                  key={flag}
                                  className="badge text-xs"
                                  style={{
                                    backgroundColor:
                                      flag === "Advanced"
                                        ? "hsl(142, 76%, 90%)"
                                        : flag === "Beta"
                                        ? "hsl(262, 83%, 95%)"
                                        : flag === "Premium"
                                        ? "hsl(221, 83%, 95%)"
                                        : flag === "Standard"
                                        ? "var(--secondary)"
                                        : "hsl(0, 0%, 95%)",
                                    color:
                                      flag === "Advanced"
                                        ? "hsl(142, 76%, 36%)"
                                        : flag === "Beta"
                                        ? "hsl(262, 83%, 58%)"
                                        : flag === "Premium"
                                        ? "hsl(221, 83%, 53%)"
                                        : flag === "Standard"
                                        ? "var(--secondary-foreground)"
                                        : "hsl(0, 0%, 40%)",
                                  }}
                                >
                                  {flag}
                                </span>
                              ))
                            ) : (
                              <span className="badge badge-secondary text-xs">
                                Standard
                              </span>
                            )}
                          </div>
                        </td>

                        <td>
                          <span
                            className={`badge ${
                              user.is_active
                                ? "badge-active"
                                : "badge-inactive"
                            }`}
                            style={{
                              backgroundColor:
                                user.is_active
                                  ? "hsl(142, 76%, 90%)"
                                  : "hsl(0, 90%, 95%)",
                              color:
                                user.is_active
                                  ? "#15803d"
                                  : "#b91c1c",
                              border: "none",
                              fontWeight: 600,
                            }}
                          >
                            {user.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <td>
                          <div className="button-group-edit">
                            <button
                              onClick={() => handleToggleActive(user.id, user.is_active)}
                              className={`btn-suspender ${
                                user.is_active
                                  ? "btn-secondary"
                                  : "btn-success"
                              }`}
                              title={
                                user.is_active
                                  ? "Suspend"
                                  : "Activate"
                              }
                            >
                              {user.is_active
                                ? "Suspend"
                                : "Activate"}
                            </button>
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
      />
    </div>
  );
}
