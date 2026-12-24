"use client";

import { useEffect, useState } from "react";
import { User, UserRole } from "@/lib/services/userService";
import styles from "./UserEditModal.module.css";

interface UserEditModalProps {
  user: User | null;
  isOpen: boolean;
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
  onClose,
  onSave,
}: UserEditModalProps) {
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

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const target = e.target;
    const name = target.name;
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
        role: formData.role,
        enabled: formData.enabled,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không thể lưu thay đổi tài khoản",
      );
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
            <h2 id="edit-user-modal-title">Chỉnh sửa &amp; Phân quyền</h2>
            {user.username && (
              <p className={styles.subHandle}>@{user.username}</p>
            )}
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={handleClose}
            aria-label="Đóng hộp thoại chỉnh sửa"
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

          <div className={styles.formGroup}>
            <label htmlFor="role">Vai trò hệ thống (Keycloak Role)</label>
            <select
              id="role"
              name="role"
              value={formData.role}
              onChange={handleChange}
            >
              <option value="tms-user">Nhân sự (Sử dụng ứng dụng công việc)</option>
              <option value="tms-operator">Điều hành (Giám sát &amp; vận hành)</option>
              <option value="tms-admin">Quản trị viên (Toàn quyền Cổng Admin)</option>
            </select>
            <span className={styles.fieldHint}>
              Quyền mới có hiệu lực ngay trên Keycloak SSO từ phiên làm mới tiếp theo.
            </span>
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
              <strong>Cho phép hoạt động</strong>
              <span>
                Bỏ chọn để tạm khóa tài khoản (người dùng không thể đăng nhập SSO).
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
