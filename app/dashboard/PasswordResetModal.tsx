"use client";

import { useEffect, useState } from "react";
import { User } from "@/lib/services/userService";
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
      setError("Mật khẩu mới phải có ít nhất 6 ký tự");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Mật khẩu xác nhận không trùng khớp");
      return;
    }

    try {
      setLoading(true);
      setError(null);
      await onReset(user.id, { newPassword, temporary });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể đặt lại mật khẩu",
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
            <h2 id="reset-pw-modal-title">Đặt lại mật khẩu</h2>
            <p className={styles.subHandle}>
              {user.full_name} {user.username ? `(@${user.username})` : ""}
            </p>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={() => !loading && onClose()}
            aria-label="Đóng hộp thoại đặt lại mật khẩu"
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
            <label htmlFor="reset-new-pw">Mật khẩu mới *</label>
            <input
              type="password"
              id="reset-new-pw"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)"
              required
              minLength={6}
              autoFocus
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="reset-confirm-pw">Nhập lại mật khẩu mới *</label>
            <input
              type="password"
              id="reset-confirm-pw"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Xác nhận lại mật khẩu"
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
              <strong>Đặt làm mật khẩu tạm thời</strong>
              <span>
                Người dùng bắt buộc đổi sang mật khẩu cá nhân ngay ở lần đăng nhập kế tiếp.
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
              Hủy bỏ
            </button>
            <button type="submit" className={styles.saveBtn} disabled={loading}>
              {loading ? "Đang cập nhật…" : "Lưu mật khẩu mới"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
