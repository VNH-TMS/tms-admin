"use client";

import React, { useEffect } from "react";
import styles from "./DeleteConfirmDialog.module.css";

interface DeleteConfirmDialogProps {
  isOpen: boolean;
  userName: string;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

export default function DeleteConfirmDialog({
  isOpen,
  userName,
  onConfirm,
  onCancel,
}: DeleteConfirmDialogProps) {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setError(null);
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) {
        onCancel();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, loading, onCancel]);

  const handleConfirm = async () => {
    try {
      setLoading(true);
      setError(null);
      await onConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xóa tài khoản người dùng");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={() => !loading && onCancel()}>
      <div
        className={styles.dialog}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-user-dialog-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.iconCircle} aria-hidden="true">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </div>

        <h2 id="delete-user-dialog-title">Xác nhận xóa tài khoản?</h2>

        <p>
          Bạn sắp xóa vĩnh viễn tài khoản <strong>{userName}</strong> khỏi hệ thống định danh
          Keycloak. Hành động này không thể hoàn tác.
        </p>

        {error && (
          <div className={styles.error} role="alert">
            {error}
          </div>
        )}

        <div className={styles.actions}>
          <button
            type="button"
            onClick={onCancel}
            className={styles.cancelBtn}
            disabled={loading}
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className={styles.deleteBtn}
            disabled={loading}
          >
            {loading ? "Đang xóa…" : "Xóa tài khoản"}
          </button>
        </div>
      </div>
    </div>
  );
}
