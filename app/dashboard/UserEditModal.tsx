"use client";

import { useEffect, useState } from "react";
import { User } from "@/lib/services/userService";
import styles from "./UserEditModal.module.css";

interface UserEditModalProps {
  user: User | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (
    userId: string,
    data: { firstName?: string; lastName?: string; email?: string; enabled?: boolean }
  ) => Promise<void>;
}

export default function UserEditModal({ user, isOpen, onClose, onSave }: UserEditModalProps) {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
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
    setFormData({ firstName: "", lastName: "", email: "", enabled: true });
    setError(null);
    onClose();
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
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
        enabled: formData.enabled,
      });
      setFormData({ firstName: "", lastName: "", email: "", enabled: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu thay đổi tài khoản");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !user) {
    return null;
  }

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
            <h2 id="edit-user-modal-title">Chỉnh sửa tài khoản</h2>
            {user.username && <p className={styles.subHandle}>@{user.username}</p>}
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={handleClose}
            aria-label="Đóng hộp thoại chỉnh sửa"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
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
              <label htmlFor="firstName">Họ / Tên đệm</label>
              <input
                type="text"
                id="firstName"
                name="firstName"
                value={formData.firstName}
                onChange={handleChange}
                placeholder="Ví dụ: Nguyễn"
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="lastName">Tên</label>
              <input
                type="text"
                id="lastName"
                name="lastName"
                value={formData.lastName}
                onChange={handleChange}
                placeholder="Ví dụ: Hải Vinh"
              />
            </div>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="email">Địa chỉ Email</label>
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

          <label htmlFor="enabled" className={styles.statusToggleCard}>
            <input
              type="checkbox"
              id="enabled"
              name="enabled"
              checked={formData.enabled}
              onChange={handleChange}
            />
            <div className={styles.statusToggleText}>
              <strong>Kích hoạt tài khoản</strong>
              <span>Cho phép người dùng đăng nhập qua cổng SSO Keycloak.</span>
            </div>
          </label>

          <div className={styles.actions}>
            <button
              type="button"
              onClick={handleClose}
              className={styles.cancelBtn}
              disabled={loading}
            >
              Hủy bỏ
            </button>
            <button type="submit" className={styles.saveBtn} disabled={loading}>
              {loading ? "Đang lưu…" : "Lưu thay đổi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
