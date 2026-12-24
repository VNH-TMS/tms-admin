"use client";

import { useEffect, useState } from "react";
import { User, UserRole } from "@/lib/services/userService";
import { useThemeLocale } from "@/app/components/ThemeLocaleContext";
import styles from "./UserEditModal.module.css";

interface UserEditModalProps {
  user: User | null;
  isOpen: boolean;
  currentUserId?: string;
  currentUserRole?: "tms-admin" | "tms-manager";
  onClose: () => void;
  onSave: (
    userId: string,
    data: {
      firstName?: string;
      lastName?: string;
      email?: string;
      enabled?: boolean;
      role?: UserRole;
    },
  ) => Promise<void>;
}

export default function UserEditModal({
  user,
  isOpen,
  currentUserId = "",
  currentUserRole = "tms-manager",
  onClose,
  onSave,
}: UserEditModalProps) {
  const { t } = useThemeLocale();
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    role: "tms-user" as UserRole,
    enabled: true,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user && isOpen) {
      let firstName = user.first_name ?? "";
      let lastName = user.last_name ?? "";

      if (user.first_name === undefined && user.last_name === undefined) {
        const nameParts = user.full_name.split(" ");
        firstName = nameParts[0] || "";
        lastName = nameParts.slice(1).join(" ") || "";
      }

      setFormData({
        firstName,
        lastName,
        email: user.email,
        role: user.keycloak_role || "tms-user",
        enabled: user.is_active,
      });
      setError(null);
    }
  }, [user, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, loading, onClose]);

  const handleClose = () => {
    if (loading) return;
    setError(null);
    onClose();
  };

  if (!isOpen || !user) {
    return null;
  }

  const isSelf = Boolean(currentUserId && user.id === currentUserId);
  const isCallerTopAdmin = currentUserRole === "tms-admin";
  const canToggleActive = isCallerTopAdmin && !isSelf;
  const canChangeRole =
    !isSelf &&
    (isCallerTopAdmin ||
      (user.keycloak_role !== "tms-admin" &&
        user.keycloak_role !== "tms-manager"));

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const target = e.target;
    const name = target.name;
    if (name === "enabled" && !canToggleActive) return;
    if (name === "role" && !canChangeRole) return;
    const value =
      target instanceof HTMLInputElement && target.type === "checkbox"
        ? target.checked
        : target.value;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      setLoading(true);
      setError(null);
      await onSave(user.id, {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        ...(canChangeRole ? { role: formData.role } : {}),
        ...(canToggleActive ? { enabled: formData.enabled } : {}),
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t("Không thể lưu thay đổi tài khoản", "Unable to save account changes"),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.overlay} onClick={handleClose}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-user-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.header}>
          <div>
            <h2 id="edit-user-modal-title">
              {t("Chỉnh sửa & Phân quyền", "Edit Profile & Permissions")}{" "}
              {isSelf ? t("(Tài khoản của bạn)", "(Your Account)") : ""}
            </h2>
            {user.username && (
              <p className={styles.subHandle}>@{user.username}</p>
            )}
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={handleClose}
            aria-label={t("Đóng hộp thoại chỉnh sửa", "Close dialog")}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        {error && (
          <div className={styles.error} role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.splitRow}>
            <div className={styles.formGroup}>
              <label htmlFor="firstName">
                {t("Họ / Tên đệm", "First / Middle Name")}
              </label>
              <input
                type="text"
                id="firstName"
                name="firstName"
                value={formData.firstName}
                onChange={handleChange}
                placeholder={t("Ví dụ: Nguyễn", "e.g. John")}
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="lastName">{t("Tên", "Last Name")}</label>
              <input
                type="text"
                id="lastName"
                name="lastName"
                value={formData.lastName}
                onChange={handleChange}
                placeholder={t("Ví dụ: Hải Vinh", "e.g. Doe")}
              />
            </div>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="email">{t("Địa chỉ Email", "Email Address")}</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="user@company.vn"
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="role">
              {t("Vai trò hệ thống (Keycloak Role)", "System Role (Keycloak Role)")}
            </label>
            <select
              id="role"
              name="role"
              value={formData.role}
              onChange={handleChange}
              disabled={!canChangeRole}
              style={
                !canChangeRole
                  ? {
                      background: "var(--tms-surface-muted)",
                      color: "var(--tms-text-muted)",
                      cursor: "not-allowed",
                    }
                  : undefined
              }
            >
              <option value="tms-user">
                {t(
                  "Nhân sự (Sử dụng ứng dụng công việc)",
                  "Staff (Workforce Task Client)",
                )}
              </option>
              <option value="tms-operator">
                {t("Điều hành (Giám sát & vận hành)", "Operator (Operations Oversight)")}
              </option>
              {(isCallerTopAdmin ||
                formData.role === "tms-manager" ||
                isSelf) && (
                <option value="tms-manager">
                  {t(
                    "Manager (Quản lý nhân sự & nhóm trên Cổng Admin)",
                    "Manager (Manage users & groups in Admin Console)",
                  )}
                </option>
              )}
              {(isCallerTopAdmin ||
                formData.role === "tms-admin" ||
                isSelf) && (
                <option value="tms-admin">
                  {t(
                    "Admin (Quyền cao nhất — Quản trị toàn hệ thống)",
                    "Admin (Highest authority — Full System Admin)",
                  )}
                </option>
              )}
            </select>
            <span className={styles.fieldHint}>
              {isSelf
                ? t(
                    "Không thể tự hạ hoặc thay đổi vai trò của chính tài khoản đang đăng nhập.",
                    "You cannot demote or change the role of your own active account.",
                  )
                : !isCallerTopAdmin
                  ? t(
                      "Tài khoản Manager chỉ được phép phân quyền ở cấp Nhân sự và Điều hành.",
                      "Managers can only assign Staff and Operator roles.",
                    )
                  : t(
                      "Quyền mới có hiệu lực ngay trên Keycloak SSO từ phiên đăng nhập kế tiếp.",
                      "New permissions take effect on Keycloak SSO on the next sign-in.",
                    )}
            </span>
          </div>

          <label
            htmlFor="enabled"
            className={styles.statusToggleCard}
            style={
              !canToggleActive
                ? {
                    background: "var(--tms-surface-muted)",
                    borderColor: "var(--tms-border-strong)",
                    cursor: "not-allowed",
                    opacity: 0.85,
                  }
                : undefined
            }
          >
            <input
              type="checkbox"
              id="enabled"
              name="enabled"
              checked={formData.enabled}
              onChange={handleChange}
              disabled={!canToggleActive}
              style={!canToggleActive ? { cursor: "not-allowed" } : undefined}
            />
            <div className={styles.statusToggleText}>
              <strong>
                {t("Cho phép hoạt động", "Allow Account Access")}{" "}
                {!canToggleActive
                  ? t("— Đã khóa bảo vệ", "— Protected")
                  : ""}
              </strong>
              <span>
                {isSelf
                  ? t(
                      "Bạn không thể tự tắt trạng thái hoạt động của chính mình để đảm bảo không bị mất quyền truy cập hệ thống.",
                      "You cannot disable your own active status to prevent accidental lockout.",
                    )
                  : !isCallerTopAdmin
                    ? t(
                        "Chỉ tài khoản quyền cao nhất (Admin) mới được phép tắt trạng thái hoạt động / khóa tài khoản.",
                        "Only top-level Admin accounts are authorized to disable or lock accounts.",
                      )
                    : t(
                        "Bỏ chọn để tạm khóa tài khoản này (người dùng không thể đăng nhập SSO).",
                        "Uncheck to temporarily lock this account (prevents SSO sign-in).",
                      )}
              </span>
            </div>
          </label>

          <div className={styles.actions}>
            <button
              type="button"
              onClick={handleClose}
              className={styles.cancelBtn}
              disabled={loading}
            >
              {t("Hủy bỏ", "Cancel")}
            </button>
            <button type="submit" className={styles.saveBtn} disabled={loading}>
              {loading
                ? t("Đang lưu…", "Saving…")
                : t("Lưu thay đổi", "Save Changes")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
