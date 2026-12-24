"use client";

import { ReactNode, useEffect, useState } from "react";
import { ChatPanel } from "@/app/components/ChatPanel";
import type { AdminTabId } from "./OverviewPanel";
import styles from "./DashboardLayout.module.css";

interface DashboardLayoutProps {
  children: ReactNode;
  activeTab?: AdminTabId;
  onSelectTab?: (tab: AdminTabId) => void;
  currentRole?: "tms-admin" | "tms-manager";
  userName?: string;
}

const NAV_ITEMS: Array<{ id: AdminTabId; label: string }> = [
  { id: "overview", label: "Tổng quan" },
  { id: "users", label: "Tài khoản" },
  { id: "groups", label: "Nhóm & Cứu hộ" },
  { id: "audit", label: "Nhật ký" },
];

export default function DashboardLayout({
  children,
  activeTab = "overview",
  onSelectTab,
  currentRole = "tms-admin",
  userName = "Admin",
}: DashboardLayoutProps) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [healthOk, setHealthOk] = useState(true);

  useEffect(() => {
    let mounted = true;
    void fetch("/api/health", { cache: "no-store" })
      .then((res) => {
        if (mounted) setHealthOk(res.ok);
      })
      .catch(() => {
        if (mounted) setHealthOk(false);
      });
    return () => {
      mounted = false;
    };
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
    } finally {
      setIsLoggingOut(false);
    }
  };

  const avatarInitial = (userName.trim().charAt(0) || "A").toUpperCase();
  const roleBadgeText = currentRole === "tms-admin" ? "ADMIN" : "MANAGER";

  return (
    <div className={styles.wrapper}>
      {/* Desktop & Tablet Top App Bar */}
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <div className={styles.headerLeft}>
            <div className={styles.brand}>
              <div className={styles.logo}>VNH</div>
              <span className={styles.brandTitle}>VNH-TMS</span>
              <span
                className={styles.adminBadge}
                style={
                  currentRole === "tms-manager"
                    ? { background: "#0369A1", color: "#F0F9FF" }
                    : undefined
                }
              >
                {roleBadgeText}
              </span>
            </div>

            <span className={styles.headerDivider} aria-hidden="true" />

            <nav className={styles.navTabs} aria-label="Điều hướng quản trị">
              {NAV_ITEMS.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectTab?.(item.id)}
                    className={`${styles.navTab} ${active ? styles.navTabActive : ""}`}
                    aria-current={active ? "page" : undefined}
                  >
                    <span>{item.label}</span>
                  </button>
                );
              })}

              <a
                href="https://app.clound.io.vn/"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.navTab}
                title="Mở ứng dụng làm việc nhân sự VNH-TMS"
              >
                <span>Cổng Nhân sự</span>
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M7 17 17 7" />
                  <path d="M7 7h10v10" />
                </svg>
              </a>
            </nav>
          </div>

          <div className={styles.desktopActions}>
            <div
              className={styles.healthPill}
              title={
                healthOk
                  ? "Dịch vụ Admin hoạt động bình thường"
                  : "Kiểm tra kết nối dịch vụ"
              }
            >
              <span
                className={healthOk ? styles.healthDotOk : styles.healthDotWarn}
                aria-hidden="true"
              />
              <span className={styles.healthText}>
                {healthOk ? "Hệ thống trực tuyến" : "Kiểm tra kết nối"}
              </span>
            </div>

            <ChatPanel userName={userName} />

            <div
              className={styles.userPill}
              title={`${roleBadgeText}: ${userName}`}
            >
              <span className={styles.userAvatar} aria-hidden="true">
                {avatarInitial}
              </span>
              <span className={styles.userGreeting}>
                {userName} · {currentRole === "tms-admin" ? "Admin" : "Manager"}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className={styles.logoutBtn}
              title="Đăng xuất"
              aria-label="Đăng xuất khỏi cổng quản trị"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Top Bar (<= 768px) */}
      <header className={styles.mobileTopBar}>
        <div className={styles.mobileBrand}>
          <div className={styles.logo}>VNH</div>
          <span className={styles.mobileTitle}>TMS {roleBadgeText}</span>
        </div>

        <div className={styles.mobileActions}>
          <ChatPanel userName={userName} />
          <span className={styles.mobileAvatar} title={userName}>
            {avatarInitial}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className={styles.logoutBtn}
            title="Đăng xuất"
            aria-label="Đăng xuất khỏi cổng quản trị"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>
      </header>

      {/* Mobile Tab Bar */}
      <nav className={styles.mobileNavStrip} aria-label="Điều hướng quản trị di động">
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab?.(item.id)}
              className={`${styles.navTab} ${active ? styles.navTabActive : ""}`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Main Content */}
      <main className={styles.body}>
        <div className={styles.contentContainer}>{children}</div>
      </main>
    </div>
  );
}
