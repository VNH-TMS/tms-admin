"use client";

import { ReactNode, useState } from "react";
import styles from "./DashboardLayout.module.css";

interface DashboardLayoutProps {
  children: ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (response.ok) {
        window.location.href = "/";
      }
    } catch (err) {
      console.error("Logout failed:", err);
      alert("Failed to logout");
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className={styles.wrapper}>
      {/* Header */}
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <div className={styles.headerLeft}>
            <div className={styles.logo}>TMS</div>
            <h1>Admin Dashboard</h1>
          </div>
          <button
            onClick={handleLogout}
            disabled={isLoggingOut}
            className={styles.logoutBtn}
            title="Sign Out"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
              <polyline points="16 17 21 12 16 7"></polyline>
              <line x1="21" y1="12" x2="9" y2="12"></line>
            </svg>
          </button>
        </div>
      </header>

      {/* Body */}
      <main className={styles.body}>{children}</main>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerContent}>
          <p>© 2026 Task Management System. All rights reserved.</p>
          <div className={styles.footerLinks}>
            <a href="#" target="_blank" rel="noopener noreferrer">
              Documentation
            </a>
            <a href="#" target="_blank" rel="noopener noreferrer">
              Support
            </a>
            <a href="#" target="_blank" rel="noopener noreferrer">
              Settings
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
