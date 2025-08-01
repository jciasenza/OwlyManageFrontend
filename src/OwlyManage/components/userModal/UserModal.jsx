import React, { useState, useEffect } from "react";
import { X, User, Shield, GraduationCap, BookOpen, Users, Eye, EyeOff } from "lucide-react";
import "./UserModal.css";
import Combobox from "../Combobox/Combobox";

const roleOptions = [
  { value: "admin", label: "Administrator", icon: Shield },
  { value: "course_creator", label: "Course Creator", icon: BookOpen },
  { value: "teacher", label: "Teacher", icon: GraduationCap },
  { value: "teacher_assistant", label: "Teaching Assistant", icon: Users },
  { value: "student", label: "Student", icon: User },
];

const waffleFlagOptions = [
  "Standard",
  "Advanced",
  "Beta",
  "Premium",
  "Early Access",
  "Pro Features",
];

const levelOptions = [
  { value: "level_1", label: "Level 1" },
  { value: "level_2", label: "Level 2" },
  { value: "level_3", label: "Level 3" },
];

export default function UserModal({
  isOpen,
  onClose,
  user,
  onSave,
  onDelete,
  users,
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    username: "",
    password: "",
    level: "level_1",
    is_active: true,
    date_joined: "",
    role: "student",
    tokenLimit: 1000,
    status: "active",
    waffleFlags: ["Standard"],
  });

  const [selectedWaffleFlags, setSelectedWaffleFlags] = useState(["Standard"]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || "",
        email: user.email || "",
        username: user.username || "",
        level: user.level || "level_1",
        is_active: user.is_active !== undefined ? user.is_active : true,
        date_joined: user.date_joined || "",
        role: user.role || "student",
        tokenLimit: user.tokenLimit || 1000,
        status: user.status || "active",
        waffleFlags: user.waffleFlags || ["Standard"],
      });
      setSelectedWaffleFlags(user.waffleFlags || ["Standard"]);
    } else {
      setFormData({
        name: "",
        email: "",
        username: "",
        level: "level_1",
        is_active: true,
        date_joined: "",
        role: "student",
        tokenLimit: 1000,
        status: "active",
        waffleFlags: ["Standard"],
      });
      setSelectedWaffleFlags(["Standard"]);
    }
  }, [user, isOpen]);

  const handleFormChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleWaffleFlagToggle = (flag) => {
    const newFlags = selectedWaffleFlags.includes(flag)
      ? selectedWaffleFlags.filter((f) => f !== flag)
      : [...selectedWaffleFlags, flag];

    // Ensure at least one flag is selected
    if (newFlags.length === 0) {
      return;
    }

    setSelectedWaffleFlags(newFlags);
    setFormData((prev) => ({ ...prev, waffleFlags: newFlags }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    // Validación de email único solo al crear
    if (!user && users) {
      const emailLower = formData.email.trim().toLowerCase();
      const exists = users.some(
        (u) => u.email && u.email.trim().toLowerCase() === emailLower
      );
      if (exists) {
        setError("Ya existe un usuario registrado con ese email.");
        setIsSubmitting(false);
        return;
      }
    }

    try {
      const dataToSave = {
        ...formData,
        waffleFlags: selectedWaffleFlags,
      };
      await onSave(dataToSave, user ? "PATCH" : "POST");
      onClose();
    } catch (error) {
      setError("Error al guardar el usuario.");
      console.error("Error saving user:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = () => {
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    if (!user) return;
    setIsDeleting(true);
    try {
      await onDelete(user.id);
      onClose();
    } catch (error) {
      setError("Error al eliminar usuario.");
      console.error("Error deleting user:", error);
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  const selectedRole =
    roleOptions.find((r) => r.value === formData.role) || roleOptions[4];
  const RoleIcon = selectedRole.icon;

  if (!isOpen) return null;

  return (
    <div className="user-mgmt-modal-overlay">
      <div className="user-mgmt-modal">
        {error && (
          <div
            style={{
              color: "red",
              marginBottom: 10,
              textAlign: "center",
              fontWeight: 500,
            }}
          >
            {error}
          </div>
        )}

        {/* Modal de advertencia para eliminar usuario */}
        {showDeleteModal && (
          <div className="user-mgmt-modal-overlay" style={{ zIndex: 1001 }}>
            <div className="user-mgmt-modal" style={{ maxWidth: 380, textAlign: 'center', padding: 32, position: 'relative' }}>
              {/* Botón X para cerrar */}
              <button
                onClick={() => setShowDeleteModal(false)}
                style={{
                  position: 'absolute',
                  top: 12,
                  right: 14,
                  background: 'none',
                  border: 'none',
                  fontSize: 20,
                  color: '#888',
                  cursor: 'pointer',
                  zIndex: 2,
                }}
                aria-label="Cerrar advertencia"
              >
                <X size={22} />
              </button>
              <div style={{ fontWeight: 600, fontSize: 18, marginBottom: 12 }}>
                Delete user <b>{formData.name || user?.name || user?.username}</b>?
              </div>
              <div style={{ color: '#b91c1c', marginBottom: 24 }}>
                This action <b>cannot be undone</b>.<br />Are you sure you want to delete this user?
              </div>
              <div style={{ display: 'flex', gap: 16, justifyContent: 'center' }}>
                <button
                  className="button-save"
                  style={{ background: '#f3f4f6', color: '#222', border: '1px solid #ccc' }}
                  onClick={() => setShowDeleteModal(false)}
                  disabled={isDeleting}
                  aria-label="Cancel"
                >
                  Cancel
                </button>
                <button
                  className="button-delete"
                  onClick={handleConfirmDelete}
                  disabled={isDeleting}
                  aria-label="Delete user"
                >
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Modal Header */}
        <div className="flex justify-between items-center mb-6 user-mgmt-modal-header">
          {user && (
            <div className="bg-gray-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <div
                  className="user-avatar"
                  style={{ backgroundColor: "hsl(262, 83%, 95%)" }}
                >
                  <span
                    className="font-semibold"
                    style={{ color: "var(--primary)" }}
                  >
                    {user.name?.charAt(0) || "U"}
                  </span>
                </div>
                <div>
                  <p
                    className="owly-user-management-name"
                    style={{ fontWeight: "bold", fontSize: "1rem" }}
                  >
                    {user.name}
                  </p>
                  <p
                    className="owly-user-management-email"
                    style={{ fontSize: "0.8rem", color: "rgb(28 28 28)" }}
                  >
                    {user.email}
                  </p>
                </div>
              </div>
            </div>
          )}
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              fontSize: 28,
              color: "#888",
              zIndex: 200,
            }}
            disabled={isSubmitting || isDeleting}
          >
            <X size={24} />
          </button>
        </div>

        {/* Modal Content */}
        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-6">
            {/* Name Field */}
            <div className="item-custom">
              <label className="label-custom">Full Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => handleFormChange("name", e.target.value)}
                className="user-mgmt-filter-select"
                placeholder="e.g. John Smith"
                required
                disabled={isSubmitting || isDeleting}
              />
            </div>

            {/* Username y Email solo en creación */}
            {!user && (
              <>
                <div className="item-custom">
                  <label className="label-custom">Username</label>
                  <input
                    type="text"
                    value={formData.username}
                    onChange={(e) =>
                      handleFormChange("username", e.target.value)
                    }
                    className="user-mgmt-filter-select"
                    placeholder="e.g. jsmith"
                    required
                    disabled={isSubmitting || isDeleting}
                  />
                </div>
                <div className="item-custom">
                  <label className="label-custom">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleFormChange("email", e.target.value)}
                    className="user-mgmt-filter-select"
                    placeholder="user@university.edu"
                    required
                    disabled={isSubmitting || isDeleting}
                  />
                </div>
                <div className="item-custom">
                  <label className="label-custom">Password</label>
                  <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                    <input
                      type={showPassword ? "text" : "password"}
                      value={formData.password}
                      onChange={(e) => handleFormChange("password", e.target.value)}
                      className="user-mgmt-filter-select"
                      placeholder="Password"
                      required
                      disabled={isSubmitting || isDeleting}
                      style={{ paddingRight: 36 }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      tabIndex={-1}
                      style={{
                        position: "absolute",
                        right: 8,
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        padding: 0,
                        display: "flex",
                        alignItems: "center"
                      }}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* Fecha de alta (solo edición) */}
            {user && (
              <div className="item-custom">
                <label className="label-custom">Fecha de alta</label>
                <div
                  className="user-mgmt-filter-select"
                  style={{ padding: "0.5rem 1rem", border: "none" }}
                >
                  {formData.date_joined
                    ? new Date(formData.date_joined).toLocaleString()
                    : ""}
                </div>
              </div>
            )}

            {/* Level Field */}
            <div className="item-custom">
              <label className="label-custom">Level</label>
              <Combobox
                value={formData.level}
                options={levelOptions}
                onChange={(val) => handleFormChange("level", val)}
                label="Nivel"
              />
            </div>

            {/* Role Field */}
            <div className="item-custom">
              <label className="label-custom">Role</label>
              <Combobox
                value={formData.role}
                options={roleOptions}
                onChange={(val) => handleFormChange("role", val)}
                label="Rol"
              />
            </div>
            <div className="label-inline">
              <RoleIcon size={16} style={{ color: "var(--primary)" }} />
              <span>Rol seleccionado: {selectedRole.label}</span>
            </div>

            {/* Token Limit Field */}
            <div className="item-custom">
              <label className="label-custom">Token Limit (per month)</label>
              <input
                type="number"
                value={formData.tokenLimit}
                onChange={(e) =>
                  handleFormChange("tokenLimit", parseInt(e.target.value) || 0)
                }
                className="user-mgmt-filter-select"
                min="0"
                step="100"
                placeholder="e.g. 1000"
                disabled={isSubmitting || isDeleting}
              />
            </div>

            {/* Waffle Flags */}
            <div>
              <label className="label-custom">Feature Flags</label>
              <div className="space-y-2">
                {waffleFlagOptions.map((flag) => (
                  <label key={flag} className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={selectedWaffleFlags.includes(flag)}
                      onChange={() => handleWaffleFlagToggle(flag)}
                      className="rounded"
                      disabled={isSubmitting || isDeleting}
                    />
                    <span
                      className={`badge ${
                        flag === "Advanced"
                          ? "badge-success"
                          : flag === "Beta"
                          ? "text-purple-800"
                          : flag === "Premium"
                          ? "text-blue-800"
                          : flag === "Standard"
                          ? "badge-secondary"
                          : "text-gray-800"
                      }`}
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
                      }}
                    >
                      {flag}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Activo Field (Combobox) */}
            <div className="item-custom">
              <label className="label-custom">Estado</label>
              <Combobox
                value={formData.is_active ? "active" : "inactive"}
                options={[
                  { value: "active", label: "Activo" },
                  { value: "inactive", label: "Inactivo" },
                ]}
                onChange={val => handleFormChange("is_active", val === "active")}
                label="Estado"
                disabled={isSubmitting || isDeleting}
              />
            </div>

          </div>

          {/* Modal Footer */}
          <div className="actions-footer">
            <button
              type="button"
              onClick={onClose}
              className="button-cancel"
              disabled={isSubmitting || isDeleting}
            >
              Cancel
            </button>
            {user && (
              <button
                type="button"
                className="button-delete"
                onClick={handleDelete}
                disabled={isSubmitting || isDeleting}
                style={{ marginRight: 8 }}
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            )}
            <button
              type="submit"
              className="button-save"
              disabled={
                isSubmitting || isDeleting || !formData.name || !formData.email
              }
            >
              <span>
                {isSubmitting
                  ? "Saving..."
                  : user
                  ? "Save Changes"
                  : "Create User"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
