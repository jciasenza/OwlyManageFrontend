import React, { useState, useEffect } from "react";
import { X, Eye, EyeOff } from "lucide-react";
import "./UserModal.css";
import customFetch from "../../../helpers/axios";
import Combobox from "../Combobox/Combobox";

import { UserContext } from "../../../UserContext";

export default function UserModal({
  isOpen,
  onClose,
  user,
  onSave,
  onDelete,
  users,
  tokenLimits = {},
  levelOptions = [],
}) {
  const [organizationOptions, setOrganizationOptions] = useState([]);
  // Align with rest of app: context may be the user object or an object with { user, access }
  const userCtx = React.useContext(UserContext);
  const accessToken = userCtx?.access || userCtx?.user?.access || userCtx?.token;

  useEffect(() => {
    async function fetchOrganizations() {
      try {
        const headers = accessToken
          ? { headers: { Authorization: `Bearer ${accessToken}` } }
          : {};
        const response = await customFetch.get(
          "/api/organizations/organization/dropdown/",
          headers
        );
        setOrganizationOptions(
          response.data.map((org) => ({ value: org.id, label: org.name || `Org #${org.id}` }))
        );
      } catch (error) {
        setOrganizationOptions([]);
      }
    }
    fetchOrganizations();
  }, [accessToken]);

  const [showPassword, setShowPassword] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [formData, setFormData] = useState(() => {
    return {
      name: "",
      email: "",
      username: "",
      password: "",
      level: user?.level ?? "",
      organization_id: user?.organization_id ?? "",
      is_active: true,
      date_joined: "",
      is_staff: false,
      tokenLimit: 1000,
    };
  });

  // Normaliza organization_id cuando user traiga solo el nombre de la organización
  useEffect(() => {
    if (user && organizationOptions.length > 0) {
      let orgId = user.organization_id || "";
      
      // Si no hay organization_id pero hay un objeto organization con id
      if (!orgId && user.organization && user.organization.id) {
        orgId = user.organization.id;
      }
      // Si no hay id pero hay un nombre de organización, buscamos por nombre
      else if (!orgId && user.organization) {
        // Si organization es un string (nombre)
        if (typeof user.organization === "string") {
          const orgMatch = organizationOptions.find(
            (opt) => opt.label === user.organization
          );
          if (orgMatch) {
            orgId = orgMatch.value;
          }
        }
        // Si organization es un objeto con nombre pero sin id
        else if (user.organization.name) {
          const orgMatch = organizationOptions.find(
            (opt) => opt.label === user.organization.name
          );
          if (orgMatch) {
            orgId = orgMatch.value;
          }
        }
      }
      
      // Actualizar formData solo si encontramos un id y es diferente al actual
      if (orgId && formData.organization_id !== orgId) {
        setFormData((prev) => ({ ...prev, organization_id: orgId }));
      }
    }
  }, [user, organizationOptions, formData.organization_id]);



  // Actualiza el nivel si cambia el usuario (edición)
  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        level: user.level ?? "",
      }));
    }
  }, [user]);

  // Actualiza tokenLimit automáticamente al cambiar el nivel
  useEffect(() => {
    if (tokenLimits && formData.level) {
      const limit = tokenLimits[formData.level] ?? tokenLimits[String(formData.level)];
      if (limit != null) {
        setFormData((prev) => ({
          ...prev,
          tokenLimit: limit,
        }));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.level]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  // Refactor: Esperar a que tanto user como organizationOptions estén listos
  useEffect(() => {
    if (user && organizationOptions.length > 0) {
      let orgId = user.organization_id || "";
      
      // Si no hay organization_id pero hay un objeto organization con id
      if (!orgId && user.organization && user.organization.id) {
        orgId = user.organization.id;
      }
      // Si no hay id pero hay un nombre de organización, buscamos por nombre
      else if (!orgId && user.organization) {
        // Si organization es un string (nombre)
        if (typeof user.organization === "string") {
          const orgMatch = organizationOptions.find(
            (opt) => opt.label === user.organization
          );
          if (orgMatch) {
            orgId = orgMatch.value;
          }
        }
        // Si organization es un objeto con nombre pero sin id
        else if (user.organization.name) {
          const orgMatch = organizationOptions.find(
            (opt) => opt.label === user.organization.name
          );
          if (orgMatch) {
            orgId = orgMatch.value;
          }
        }
      }
      
      setFormData({
        name: user.name || "",
        email: user.email || "",
        username: user.username || "",
        password: "",
        level: user.level || "level_1",
        organization_id: orgId,
        is_active: user.is_active !== undefined ? user.is_active : true,
        date_joined: user.date_joined || "",
        is_staff: user.is_staff === true,
        tokenLimit: user.tokenLimit || 1000,
      });
    } else if (!user) {
      setFormData({
        name: "",
        email: "",
        username: "",
        password: "",
        level: "level_1",
        organization_id: "",
        is_active: true,
        date_joined: "",
        is_staff: false,
        tokenLimit: 1000,
      });
    }
  }, [user, organizationOptions, isOpen]);

  const handleFormChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setPasswordError("");

    // Validación de confirm password solo al crear
    if (!user && formData.password !== confirmPassword) {
      setPasswordError("Passwords do not match");
      return;
    }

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
      // Asegurar que organization_id sea un número o null, nunca un objeto
      let organizationId = formData.organization_id;
      
      // Si es un objeto (como cuando viene del backend), extraer solo el ID
      if (organizationId && typeof organizationId === 'object' && organizationId.id) {
        organizationId = organizationId.id;
      }
      
      // Si es una cadena vacía o falsy, convertir a null
      if (!organizationId || organizationId === '') {
        organizationId = null;
      }
      
      // Asegurar que sea un número si no es null
      if (organizationId !== null && typeof organizationId === 'string') {
        const parsed = parseInt(organizationId, 10);
        organizationId = isNaN(parsed) ? null : parsed;
      }
      
      const dataToSave = {
        name: formData.name,
        email: formData.email,
        username: formData.username,
        level: formData.level,
        is_active: formData.is_active,
        is_staff: formData.is_staff,
        tokenLimit: formData.tokenLimit,
        organization_id: organizationId, // Ahora garantizado que es número o null
      };
      

      // Solo incluir password si es creación
      if (!user) {
        dataToSave.password = formData.password;
      }

      await onSave(dataToSave, user ? "PATCH" : "POST");
      setConfirmPassword("");
      setShowPasswordConfirm(false);
      setPasswordError("");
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

  if (!isOpen) return null;

  return (
    <div
      className={
        isOpen ? "user-mgmt-modal-overlay" : "user-mgmt-modal-overlay hidden"
      }
    >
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
            <div
              className="user-mgmt-modal"
              style={{
                maxWidth: 380,
                textAlign: "center",
                padding: 32,
                position: "relative",
              }}
            >
              {/* Botón X para cerrar */}
              <button
                onClick={() => setShowDeleteModal(false)}
                style={{
                  position: "absolute",
                  top: 12,
                  right: 14,
                  background: "none",
                  border: "none",
                  fontSize: 20,
                  color: "#888",
                  cursor: "pointer",
                  zIndex: 2,
                }}
                aria-label="Cerrar advertencia"
              >
                <X size={22} />
              </button>
              <div style={{ fontWeight: 600, fontSize: 18, marginBottom: 12 }}>
                Delete user{" "}
                <b>{formData.name || user?.name || user?.username}</b>?
              </div>
              <div style={{ color: "#b91c1c", marginBottom: 24 }}>
                This action <b>cannot be undone</b>.<br />
                Are you sure you want to delete this user?
              </div>
              <div
                style={{ display: "flex", gap: 16, justifyContent: "center" }}
              >
                <button
                  className="button-save"
                  style={{
                    background: "#f3f4f6",
                    color: "#222",
                    border: "1px solid #ccc",
                  }}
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
                  {isDeleting ? "Deleting..." : "Delete"}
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
                value={formData.name ?? ""}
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
                    value={formData.username ?? ""}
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
                    value={formData.email ?? ""}
                    onChange={(e) => handleFormChange("email", e.target.value)}
                    className="user-mgmt-filter-select"
                    placeholder="user@university.edu"
                    required
                    disabled={isSubmitting || isDeleting}
                  />
                </div>
                <div className="item-custom">
                  <label className="label-custom">Password</label>
                  <div
                    style={{
                      position: "relative",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <input
                      type={showPassword ? "text" : "password"}
                      value={formData.password ?? ""}
                      onChange={(e) =>
                        handleFormChange("password", e.target.value)
                      }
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
                        alignItems: "center",
                      }}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
                <div className="item-custom">
                  <label className="label-custom">Confirm Password</label>
                  <div
                    style={{
                      position: "relative",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <input
                      type={showPasswordConfirm ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="user-mgmt-filter-select"
                      placeholder="Confirm Password"
                      required
                      disabled={isSubmitting || isDeleting}
                      style={{ paddingRight: 36 }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswordConfirm((prev) => !prev)}
                      tabIndex={-1}
                      style={{
                        position: "absolute",
                        right: 8,
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        padding: 0,
                        display: "flex",
                        alignItems: "center",
                      }}
                    >
                      {showPasswordConfirm ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>
                {passwordError && (
                  <div
                    style={{
                      color: "#b91c1c",
                      marginBottom: 8,
                      fontWeight: 500,
                    }}
                  >
                    {passwordError}
                  </div>
                )}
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

            {/* Organización Field */}
            <div className="item-custom">
              <label className="label-custom">Organización</label>
              {user ? (
                // Edit mode: read-only display
                <input
                  type="text"
                  className="user-mgmt-filter-select"
                  value={
                    (
                      (typeof user?.organization === "string" && user.organization) ||
                      user?.organization?.name ||
                      organizationOptions.find((opt) => opt.value === formData.organization_id)?.label ||
                      (formData.organization_id ? formData.organization_id.name : "")
                    )
                  }
                  readOnly
                  disabled
                />
              ) : (
                // Create mode: editable dropdown
                <Combobox
                  value={formData.organization_id}
                  options={organizationOptions}
                  onChange={(val) => handleFormChange("organization_id", val)}
                  label="Organización"
                  placeholder="Selecciona una organización"
                  disabled={isSubmitting || isDeleting}
                />
              )}
            </div>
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

            {/* Token Limit Field (solo lectura) */}
            <div className="item-custom">
              <label className="label-custom">Token Limit (per month): </label>
              <div
                className="user-mgmt-filter-select"
                style={{ border: "none", color: "#222", fontWeight: 600 }}
              >
                {(() => {
                  const val = tokenLimits?.[formData.level] ?? tokenLimits?.[String(formData.level)];
                  return val != null ? val : "0";
                })()}
              </div>
            </div>

            {/* is_staff Field */}
            <div className="item-custom">
              <label className="label-custom">Role</label>
              <Combobox
                value={formData.is_staff ? "admin" : "student"}
                options={[
                  { value: "admin", label: "Administrator" },
                  { value: "student", label: "Student" },
                ]}
                onChange={(val) =>
                  handleFormChange("is_staff", val === "admin")
                }
                label="Role"
                disabled={isSubmitting || isDeleting}
              />
            </div>

            {/* Activo Field (Combobox) */}
            <div className="item-custom">
              <label className="label-custom">State</label>
              <Combobox
                value={formData.is_active ? "active" : "inactive"}
                options={[
                  { value: "active", label: "Active" },
                  { value: "inactive", label: "Inactive" },
                ]}
                onChange={(val) =>
                  handleFormChange("is_active", val === "active")
                }
                label="State"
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
