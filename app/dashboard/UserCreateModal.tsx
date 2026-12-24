"use client";

import { useEffect, useState } from "react";
import { UserRole } from "@/lib/services/userService";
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
        err instanceof Error ? err.message : "Không thể tạo tài khoản mới",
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
            <h2 id="create-user-modal-title">Tạo tài khoản nhân sự mới</h2>
            <p className={styles.subHandle}>Khởi tạo trực tiếp trên Keycloak SSO</p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={resetAndClose}
            aria-label="Đóng hộp thoại tạo tài khoản"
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
              <label htmlFor="new-username">Tên đăng nhập (Username) *</label>
              <input
                type="text"
                id="new-username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="vd: nguyenvana"
                required
                minLength={3}
                autoFocus
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="new-email">Địa chỉ Email *</label>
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
              <label htmlFor="new-firstName">Họ / Tên đệm</label>
              <input
                type="text"
                id="new-firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Nguyễn Văn"
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="new-lastName">Tên</label>
              <input
                type="text"
                id="new-lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="An"
              />
            </div>
          </div>

          <div className={styles.splitRow}>
            <div className={styles.formGroup}>
              <label htmlFor="new-password">Mật khẩu khởi tạo *</label>
              <input
                type="password"
                id="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tối thiểu 6 ký tự"
                required
                minLength={6}
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="new-role">Vai trò hệ thống</label>
              <select
                id="new-role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
              >
                <option value="tms-user">Nhân sự</option>
                <option value="tms-operator">Điều hành</option>
                {isCallerTopAdmin && (
                  <>
                    <option value="tms-manager">Manager</option>
                    <option value="tms-admin">Admin (Cao nhất)</option>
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
              <strong>Buộc đổi mật khẩu ở lần đăng nhập đầu tiên</strong>
              <span>
                Nếu bật, Keycloak sẽ yêu cầu nhân viên tự đặt mật khẩu riêng ngay khi đăng nhập.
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
              Hủy bỏ
            </button>
            <button type="submit" className={styles.saveBtn} disabled={loading}>
              {loading ? "Đang khởi tạo…" : "Tạo tài khoản"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
