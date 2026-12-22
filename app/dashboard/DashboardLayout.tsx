"use client";

import { ReactNode, useEffect, useState } from "react";
import { ChatPanel } from "@/app/components/ChatPanel";
import styles from "./DashboardLayout.module.css";

interface DashboardLayoutProps {
  children: ReactNode;
}

function getAdminUserName(): string {
  const tokenNames = ["tms_admin_id_token", "tms_admin_access_token"];

  for (const name of tokenNames) {
    const tokenCookie = document.cookie
      .split("; ")
      .find((cookie) => cookie.startsWith(`${name}=`));
    if (!tokenCookie) continue;

    try {
      const token = tokenCookie.split("=").slice(1).join("=");
      const parts = token.split(".");
      if (parts.length >= 2 && parts[1]) {
        const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
        const payload = JSON.parse(atob(base64));
        const userName = payload.preferred_username || payload.name || payload.given_name;
        if (userName) return userName;
      }
    } catch {
      // ignore parse errors
    }
  }

  return "Admin";
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [userName, setUserName] = useState("Admin");

  useEffect(() => {
    setUserName(getAdminUserName());
  }, []);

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

          {/* Realtime actions */}
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "12px" }}>
            <ChatPanel userName={userName} />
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
