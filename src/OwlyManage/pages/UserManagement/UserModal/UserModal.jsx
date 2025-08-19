import React, { useState, useEffect } from "react";
import { Eye, EyeOff, User as UserIcon } from "lucide-react";
import "./UserModal.css";
import Combobox from "../../../components/Combobox/Combobox";
import { UserContext } from "../../../../UserContext";
import ButtonClose from "../../../components/ButtonClose/ButtonClose";
import ButtonDelete from "../../../components/ButtonDelete/ButtonDelete";
import ButtonSave from "../../../components/ButtonSave/ButtonSave";
import ButtonCancel from "../../../components/ButtonCancel/ButtonCancel";
import { useTranslation } from "react-i18next";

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
  const { t } = useTranslation('userManagement');
  // Align with rest of app: context may be the user object or an object with { user, access }
  const userCtx = React.useContext(UserContext);
  // const accessToken = userCtx?.access || userCtx?.user?.access || userCtx?.token;
  const currentUserOrganization =
    userCtx?.organization ||
    userCtx?.user?.organization_id ||
    userCtx?.organization_id;

  const [showPassword, setShowPassword] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [formData, setFormData] = useState(() => {
    return {
      name: "",
      email: "",
      username: "",
      password: "",
      level: user?.level ?? "",
      organization_id:
        currentUserOrganization?.id || currentUserOrganization || "",
      is_active: true,
      date_joined: "",
      is_staff: false,
      tokenLimit: 1000,
    };
  });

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
      const limit =
        tokenLimits[formData.level] ?? tokenLimits[String(formData.level)];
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

  // Inicializar formData cuando se abre el modal
  useEffect(() => {
    if (isOpen) {
      if (user) {
        setFormData({
          name: user.name || "",
          email: user.email || "",
          username: user.username || "",
          password: "",
          level: user.level || "level_1",
          organization_id:
            currentUserOrganization?.id || currentUserOrganization || "",
          is_active: user.is_active !== undefined ? user.is_active : true,
          date_joined: user.date_joined || "",
          is_staff: user.is_staff === true,
          tokenLimit: user.tokenLimit || 1000,
        });
      } else {
        setFormData({
          name: "",
          email: "",
          username: "",
          password: "",
          level: "level_1",
          organization_id:
            currentUserOrganization?.id || currentUserOrganization || "",
          is_active: true,
          date_joined: "",
          is_staff: false,
          tokenLimit: 1000,
        });
      }
    }
  }, [user, isOpen, currentUserOrganization]);

  const handleFormChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setPasswordError("");

    // Validación de confirm password solo al crear
    if (!user && formData.password !== confirmPassword) {
      setPasswordError(t('modal.errors.passwordMismatch'));
      return;
    }

    // Validación de email único solo al crear
    if (!user && users) {
      const emailLower = formData.email.trim().toLowerCase();
      const exists = users.some(
        (u) => u.email && u.email.trim().toLowerCase() === emailLower
      );
      if (exists) {
        setError(t('modal.errors.emailExists'));
        setIsSubmitting(false);
        return;
      }
    }

    try {
      // Usar la organización del usuario logueado
      const organizationId =
        currentUserOrganization?.id || currentUserOrganization || null;

      const dataToSave = {
        name: formData.name,
        email: formData.email,
        username: formData.username,
        level: formData.level,
        is_active: formData.is_active,
        is_staff: formData.is_staff,
        tokenLimit: formData.tokenLimit,
        organization: organizationId,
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
      setError(t('modal.errors.save'));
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
      setError(t('modal.errors.delete'));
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
              <ButtonClose
                onClick={() => setShowDeleteModal(false)}
                ariaLabel={t('modal.delete.cancel')}
                style={{ position: "absolute", top: 12, right: 14, zIndex: 2 }}
              />
              <div style={{ fontWeight: 600, fontSize: 18, marginBottom: 12 }}>
                {t('modal.delete.title', { name: (formData.name || user?.name || user?.username) })}
              </div>
              <div style={{ color: "#b91c1c", marginBottom: 24 }}>
                {t('modal.delete.warning')}<br />
                {t('modal.delete.confirm')}
              </div>
              <div
                style={{ display: "flex", gap: 16, justifyContent: "center" }}
              >
                <ButtonCancel
                  onClick={() => setShowDeleteModal(false)}
                  disabled={isDeleting}
                  ariaLabel={t('modal.delete.cancel')}
                />
                <ButtonDelete
                  onClick={handleConfirmDelete}
                  disabled={isDeleting}
                  ariaLabel={t('modal.delete.delete')}
                >
                  {isDeleting ? t('modal.delete.deleting') : t('modal.delete.delete')}
                </ButtonDelete>
              </div>
            </div>
          </div>
        )}
        {/* Modal Header */}
        <div className="user-mgmt-modal-header">
          <div className="user-mgmt-modal-title-section">
            <UserIcon size={20} aria-hidden="true" stroke="var(--primary)" />
            <h2 className="user-mgmt-modal-title">
              {user ? t('modal.title.edit') : t('modal.title.create')}
            </h2>
          </div>
          {!showDeleteModal && (
            <ButtonClose
              onClick={onClose}
              ariaLabel={t('modal.delete.cancel')}
              disabled={isSubmitting || isDeleting}
            />
          )}
        </div>

        {/* Modal Content */}
        <form onSubmit={handleSubmit}>
          <div className="form-custom-user">
            {/* Name Field */}
            <div className="item-custom">
              <label className="label-custom">{t('modal.fields.fullName')}</label>
              <input
                type="text"
                value={formData.name ?? ""}
                onChange={(e) => handleFormChange("name", e.target.value)}
                className="user-mgmt-filter-select"
                placeholder={t('modal.placeholders.fullName')}
                required
                disabled={isSubmitting || isDeleting}
              />
            </div>

            {/* Username y Email solo en creación */}
            {!user && (
              <>
                <div className="item-custom">
                  <label className="label-custom">{t('modal.fields.username')}</label>
                  <input
                    type="text"
                    value={formData.username ?? ""}
                    onChange={(e) =>
                      handleFormChange("username", e.target.value)
                    }
                    className="user-mgmt-filter-select"
                    placeholder={t('modal.placeholders.username')}
                    required
                    disabled={isSubmitting || isDeleting}
                  />
                </div>
                <div className="item-custom">
                  <label className="label-custom">{t('modal.fields.email')}</label>
                  <input
                    type="email"
                    value={formData.email ?? ""}
                    onChange={(e) => handleFormChange("email", e.target.value)}
                    className="user-mgmt-filter-select"
                    placeholder={t('modal.placeholders.email')}
                    required
                    disabled={isSubmitting || isDeleting}
                  />
                </div>
                <div className="item-custom">
                  <label className="label-custom">{t('modal.fields.password')}</label>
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
                      placeholder={t('modal.placeholders.password')}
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
                  <label className="label-custom">{t('modal.fields.confirmPassword')}</label>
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
                      placeholder={t('modal.placeholders.confirmPassword')}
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
              <div className="item-custom item-inline">
                <label className="label-custom" style={{ marginBottom: 0, width: "70%", padding: 0 }}>
                  {t('modal.fields.joinDate')}
                </label>
                <div
                  className="user-mgmt-filter-select"
                  style={{ border: "none", color: "#222", fontWeight: 600, textAlign: "left" }}
                >
                  {formData.date_joined
                    ? new Date(formData.date_joined).toLocaleString()
                    : ""}
                </div>
              </div>
            )}

            {/* Organización Field */}
            <div className="item-custom">
              <label className="label-custom">{t('modal.fields.organization')}</label>
              <input
                type="text"
                className="user-mgmt-filter-select"
                value={currentUserOrganization?.name || "Aulasneo"}
                readOnly
                disabled
              />
            </div>
            {/* Level Field */}
            <div className="item-custom">
              <label className="label-custom">{t('modal.fields.level')}</label>
              <Combobox
                value={formData.level}
                options={levelOptions}
                onChange={(val) => handleFormChange("level", val)}
                label={t('modal.fields.level')}
                className="combobox-full"
              />
            </div>

            {/* Token Limit Field (solo lectura) */}
            <div className="item-custom item-inline">
              <label
                className="label-custom"
                style={{ marginBottom: 0, width: "70%", padding: 0 }}
              >
                {t('modal.fields.tokenLimit')}{" "}
              </label>
              <div
                className="user-mgmt-filter-select"
                style={{
                  border: "none",
                  color: "#222",
                  fontWeight: 600,
                  textAlign: "left",
                }}
              >
                {(() => {
                  const val =
                    tokenLimits?.[formData.level] ??
                    tokenLimits?.[String(formData.level)];
                  return val != null ? val : "0";
                })()}
              </div>
            </div>

            {/* is_staff Field */}
            <div className="item-custom">
              <label className="label-custom">{t('modal.fields.role')}</label>
              <Combobox
                value={formData.is_staff ? "admin" : "student"}
                options={[
                  { value: "admin", label: t('modal.options.role.admin') },
                  { value: "student", label: t('modal.options.role.student') },
                ]}
                onChange={(val) =>
                  handleFormChange("is_staff", val === "admin")
                }
                label={t('modal.fields.role')}
                disabled={isSubmitting || isDeleting}
                className="combobox-full"
              />
            </div>

            {/* Activo Field (Combobox) */}
            <div className="item-custom">
              <label className="label-custom">{t('modal.fields.state')}</label>
              <Combobox
                value={formData.is_active ? "active" : "inactive"}
                options={[
                  { value: "active", label: t('modal.options.state.active') },
                  { value: "inactive", label: t('modal.options.state.inactive') },
                ]}
                onChange={(val) =>
                  handleFormChange("is_active", val === "active")
                }
                label={t('modal.fields.state')}
                disabled={isSubmitting || isDeleting}
                className="combobox-full"
              />
            </div>
          </div>

          {/* Modal Footer */}
          <div className="actions-footer-delete">
            {user && (
              <ButtonDelete
                onClick={handleDelete}
                disabled={isSubmitting || isDeleting}
                style={{ marginRight: 8 }}
              >
                {isDeleting ? t('modal.delete.deleting') : t('modal.delete.delete')}
              </ButtonDelete>
            )}
            <div className="actions-footer">
              <ButtonCancel
                onClick={onClose}
                ariaLabel={t('modal.delete.cancel')}
                disabled={isSubmitting || isDeleting}
              />
              <ButtonSave
                type="submit"
                ariaLabel={user ? t('common:buttons.update') : t('common:buttons.save')}
                isEdit={!!user}
                isLoading={isSubmitting}
                disabled={
                  isSubmitting ||
                  isDeleting ||
                  !formData.name ||
                  !formData.email
                }
              />
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
