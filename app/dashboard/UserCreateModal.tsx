"use client";

import { useEffect, useState } from "react";
import { UserRole } from "@/lib/services/userService";
import { useThemeLocale } from "@/app/components/ThemeLocaleContext";
import styles from "./UserEditModal.module.css";

interface UserCreateModalProps {
  isOpen: boolean;
  currentUserRole?: "tms-admin" | "tms-manager";
  onClose: () => void;
  onCreate: (payload: {
    username: string;
    email: string;
    firstName?: string;
    lastName?: string;
    password: string;
    temporaryPassword: boolean;
    role: UserRole;
  }) => Promise<void>;
}

export default function UserCreateModal({
  isOpen,
  currentUserRole = "tms-manager",
  onClose,
  onCreate,
}: UserCreateModalProps) {
  const { t } = useThemeLocale();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [password, setPassword] = useState("");
  const [temporaryPassword, setTemporaryPassword] = useState(false);
  const [role, setRole] = useState<UserRole>("tms-user");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isCallerTopAdmin = currentUserRole === "tms-admin";

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, loading, onClose]);

  const resetAndClose = () => {
    if (loading) return;
    setUsername("");
    setEmail("");
    setFirstName("");
    setLastName("");
    setPassword("");
    setTemporaryPassword(false);
    setRole("tms-user");
    setError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      await onCreate({
        username: username.trim(),
        email: email.trim(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        password,
        temporaryPassword,
        role,
      });
      setUsername("");
      setEmail("");
      setFirstName("");
      setLastName("");
      setPassword("");
      setTemporaryPassword(false);
      setRole("tms-user");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t("Không thể tạo tài khoản mới", "Unable to create new account"),
      );
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={resetAndClose}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-user-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.header}>
          <div>
            <h2 id="create-user-modal-title">
              {t("Tạo tài khoản nhân sự mới", "Create New Workforce Account")}
            </h2>
            <p className={styles.subHandle}>
              {t("Khởi tạo trực tiếp trên Keycloak SSO", "Provisioned directly on Keycloak SSO")}
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={resetAndClose}
            aria-label={t("Đóng hộp thoại tạo tài khoản", "Close dialog")}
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
              <label htmlFor="new-username">
                {t("Tên đăng nhập (Username) *", "Username *")}
              </label>
              <input
                type="text"
                id="new-username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={t("vd: nguyenvana", "e.g. johndoe")}
                required
                minLength={3}
                autoFocus
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="new-email">
                {t("Địa chỉ Email *", "Email Address *")}
              </label>
              <input
                type="email"
                id="new-email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vana@company.vn"
                required
              />
            </div>
          </div>

          <div className={styles.splitRow}>
            <div className={styles.formGroup}>
              <label htmlFor="new-firstName">
                {t("Họ / Tên đệm", "First / Middle Name")}
              </label>
              <input
                type="text"
                id="new-firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder={t("Nguyễn Văn", "John")}
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="new-lastName">{t("Tên", "Last Name")}</label>
              <input
                type="text"
                id="new-lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder={t("An", "Doe")}
              />
            </div>
          </div>

          <div className={styles.splitRow}>
            <div className={styles.formGroup}>
              <label htmlFor="new-password">
                {t("Mật khẩu khởi tạo *", "Initial Password *")}
              </label>
              <input
                type="password"
                id="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("Tối thiểu 6 ký tự", "Minimum 6 characters")}
                required
                minLength={6}
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="new-role">
                {t("Vai trò hệ thống", "System Role")}
              </label>
              <select
                id="new-role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
              >
                <option value="tms-user">{t("Nhân sự", "Staff")}</option>
                <option value="tms-operator">{t("Điều hành", "Operator")}</option>
                {isCallerTopAdmin && (
                  <>
                    <option value="tms-manager">Manager</option>
                    <option value="tms-admin">
                      {t("Admin (Cao nhất)", "Admin (Highest)")}
                    </option>
                  </>
                )}
              </select>
            </div>
          </div>

          <label htmlFor="new-temp-pw" className={styles.statusToggleCard}>
            <input
              type="checkbox"
              id="new-temp-pw"
              checked={temporaryPassword}
              onChange={(e) => setTemporaryPassword(e.target.checked)}
            />
            <div className={styles.statusToggleText}>
              <strong>
                {t(
                  "Buộc đổi mật khẩu ở lần đăng nhập đầu tiên",
                  "Require password change on first login",
                )}
              </strong>
              <span>
                {t(
                  "Nếu bật, Keycloak sẽ yêu cầu nhân viên tự đặt mật khẩu riêng ngay khi đăng nhập.",
                  "When enabled, Keycloak forces the employee to set a personal password on first sign-in.",
                )}
              </span>
            </div>
          </label>

          <div className={styles.actions}>
            <button
              type="button"
              onClick={resetAndClose}
              className={styles.cancelBtn}
              disabled={loading}
            >
              {t("Hủy bỏ", "Cancel")}
            </button>
            <button type="submit" className={styles.saveBtn} disabled={loading}>
              {loading
                ? t("Đang khởi tạo…", "Creating…")
                : t("Tạo tài khoản", "Create Account")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
