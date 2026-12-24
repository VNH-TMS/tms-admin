"use client";

import { useEffect, useState } from "react";
import { User } from "@/lib/services/userService";
import { useThemeLocale } from "@/app/components/ThemeLocaleContext";
import styles from "./UserEditModal.module.css";

interface PasswordResetModalProps {
  user: User | null;
  isOpen: boolean;
  onClose: () => void;
  onReset: (
    userId: string,
    payload: { newPassword: string; temporary: boolean },
  ) => Promise<void>;
}

export default function PasswordResetModal({
  user,
  isOpen,
  onClose,
  onReset,
}: PasswordResetModalProps) {
  const { t } = useThemeLocale();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [temporary, setTemporary] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setNewPassword("");
      setConfirmPassword("");
      setTemporary(false);
      setError(null);
    }
  }, [isOpen, user]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen || !user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setError(
        t(
          "Mật khẩu mới phải có ít nhất 6 ký tự",
          "New password must be at least 6 characters",
        ),
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(
        t(
          "Mật khẩu xác nhận không trùng khớp",
          "Password confirmation does not match",
        ),
      );
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await onReset(user.id, { newPassword, temporary });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t("Không thể đặt lại mật khẩu", "Unable to reset password"),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.overlay} onClick={() => !loading && onClose()}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-pw-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.header}>
          <div>
            <h2 id="reset-pw-modal-title">
              {t("Đặt lại mật khẩu", "Reset Password")}
            </h2>
            <p className={styles.subHandle}>
              {user.full_name} {user.username ? `(@${user.username})` : ""}
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={() => !loading && onClose()}
            aria-label={t("Đóng hộp thoại đặt lại mật khẩu", "Close dialog")}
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
          <div className={styles.formGroup}>
            <label htmlFor="reset-new-pw">
              {t("Mật khẩu mới *", "New Password *")}
            </label>
            <input
              type="password"
              id="reset-new-pw"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={t(
                "Nhập mật khẩu mới (tối thiểu 6 ký tự)",
                "Enter new password (min 6 characters)",
              )}
              required
              minLength={6}
              autoFocus
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="reset-confirm-pw">
              {t("Nhập lại mật khẩu mới *", "Confirm New Password *")}
            </label>
            <input
              type="password"
              id="reset-confirm-pw"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder={t("Xác nhận lại mật khẩu", "Re-enter new password")}
              required
              minLength={6}
            />
          </div>

          <label htmlFor="reset-temp-flag" className={styles.statusToggleCard}>
            <input
              type="checkbox"
              id="reset-temp-flag"
              checked={temporary}
              onChange={(e) => setTemporary(e.target.checked)}
            />
            <div className={styles.statusToggleText}>
              <strong>
                {t("Đặt làm mật khẩu tạm thời", "Set as temporary password")}
              </strong>
              <span>
                {t(
                  "Người dùng bắt buộc đổi sang mật khẩu cá nhân ngay ở lần đăng nhập kế tiếp.",
                  "The user will be required to set a new personal password on their next sign-in.",
                )}
              </span>
            </div>
          </label>

          <div className={styles.actions}>
            <button
              type="button"
              onClick={onClose}
              className={styles.cancelBtn}
              disabled={loading}
            >
              {t("Hủy bỏ", "Cancel")}
            </button>
            <button type="submit" className={styles.saveBtn} disabled={loading}>
              {loading
                ? t("Đang cập nhật…", "Updating…")
                : t("Lưu mật khẩu mới", "Save New Password")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
