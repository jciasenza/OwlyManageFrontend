import React, { useState } from "react";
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

// Mock data - using useState to make it editable
const initialUsers = [
  {
    id: "1",
    name: "Maria Garcia",
    email: "maria.garcia@university.edu",
    role: "student",
    department: "Engineering",
    tokenLimit: 1000,
    tokensUsed: 750,
    lastActive: "2024-07-25",
    status: "active",
    waffleFlags: ["Standard", "Beta"],
  },
  {
    id: "2",
    name: "Dr. Carlos Lopez",
    email: "carlos.lopez@university.edu",
    role: "teacher",
    department: "Mathematics",
    tokenLimit: 5000,
    tokensUsed: 2300,
    lastActive: "2024-07-25",
    status: "active",
    waffleFlags: ["Standard", "Advanced"],
  },
  {
    id: "3",
    name: "Ana Rodriguez",
    email: "ana.rodriguez@university.edu",
    role: "teacher_assistant",
    department: "Social Sciences",
    tokenLimit: 2000,
    tokensUsed: 1200,
    lastActive: "2024-07-24",
    status: "inactive",
    waffleFlags: ["Standard"],
  },
  {
    id: "4",
    name: "Prof. Isabel Martin",
    email: "isabel.martin@university.edu",
    role: "course_creator",
    department: "Chemistry",
    tokenLimit: 10000,
    tokensUsed: 4500,
    lastActive: "2024-07-25",
    status: "active",
    waffleFlags: ["Standard", "Premium", "Advanced"],
  },
  {
    id: "5",
    name: "Juan Perez",
    email: "juan.perez@university.edu",
    role: "student",
    department: "History",
    tokenLimit: 1000,
    tokensUsed: 200,
    lastActive: "2024-07-23",
    status: "inactive",
    waffleFlags: ["Standard"],
  },
];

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

export default function UserManagement() {
  const [users, setUsers] = useState(initialUsers);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      !searchTerm ||
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.department.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesRole = roleFilter === "all" || user.role === roleFilter;
    const matchesStatus =
      statusFilter === "all" || user.status === statusFilter;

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

  const handleSaveUser = async (userData) => {
    if (selectedUser) {
      // Update existing user
      setUsers((prev) =>
        prev.map((user) =>
          user.id === selectedUser.id ? { ...user, ...userData } : user
        )
      );
    } else {
      // Create new user
      const newUser = {
        id: Date.now().toString(),
        ...userData,
        tokensUsed: 0,
        lastActive: new Date().toISOString().split("T")[0],
      };
      setUsers((prev) => [...prev, newUser]);
    }
  };

  // const handleDeleteUser = (userId) => {
  //   if (window.confirm("Are you sure you want to delete this user?")) {
  //     setUsers((prev) => prev.filter((user) => user.id !== userId));
  //   }
  // };

  const handleToggleStatus = (userId) => {
    setUsers((prev) =>
      prev.map((user) =>
        user.id === userId
          ? {
              ...user,
              status: user.status === "active" ? "inactive" : "active",
            }
          : user
      )
    );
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
        <button className="user-mgmt-action-btn user-mgmt-action-btn-primary">
          <Plus size={16} />
          <span>New User</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="user-mgmt-stats grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="user-mgmt-stat-card">
          <div className="user-mgmt-stat-value text-2xl font-bold">
            {users.length}
          </div>
          <div className="user-mgmt-stat-label">Total Users</div>
          <Users style={{ color: "var(--primary)" }} size={24} />
        </div>
        <div className="user-mgmt-stat-card">
          <div className="user-mgmt-stat-label">Active Users</div>
          <div className="user-mgmt-stat-value">
            {users.filter((u) => u.status === "active").length}
          </div>
          <div
            style={{
              width: "0.75rem",
              height: "0.75rem",
              background: "#059669",
              borderRadius: "50%",
            }}
          ></div>
        </div>
        <div className="user-mgmt-stat-card">
          <div className="user-mgmt-stat-label">Teachers</div>
          <div className="user-mgmt-stat-value">
            {
              users.filter(
                (u) => u.role === "teacher" || u.role === "course_creator"
              ).length
            }
          </div>
          <GraduationCap style={{ color: "var(--primary)" }} size={24} />
        </div>

        <div className="user-mgmt-stat-card">
          <div className="user-mgmt-stat-label">Students</div>
          <div className="user-mgmt-stat-value">
            {users.filter((u) => u.role === "student").length}
          </div>
          <User style={{ color: "var(--primary)" }} size={24} />
        </div>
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
                    // const tokenPercentage =
                    //   (user.tokensUsed / user.tokenLimit) * 100;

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
                              user.status === "active"
                                ? "badge-active"
                                : "badge-inactive"
                            }`}
                            style={{
                              backgroundColor:
                                user.status === "active"
                                  ? "hsl(142, 76%, 90%)"
                                  : "hsl(0, 90%, 95%)",
                              color:
                                user.status === "active"
                                  ? "#15803d"
                                  : "#b91c1c",
                              border: "none",
                              fontWeight: 600,
                            }}
                          >
                            {user.status === "active" ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <td>
                          <div className="button-group-edit">
                            <button
                              onClick={() => handleToggleStatus(user.id)}
                              className={`btn-suspender ${
                                user.status === "active"
                                  ? "btn-secondary"
                                  : "btn-success"
                              }`}
                              title={
                                user.status === "active"
                                  ? "Suspend"
                                  : "Activate"
                              }
                            >
                              {user.status === "active"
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
        onClose={() => {
          setIsUserModalOpen(false);
          setSelectedUser(null);
        }}
        user={selectedUser}
        onSave={handleSaveUser}
      />
    </div>
  );
}
