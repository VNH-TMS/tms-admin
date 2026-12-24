"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AuditEntry, fetchUnifiedAuditLogs } from "@/lib/services/adminService";
import { useThemeLocale } from "@/app/components/ThemeLocaleContext";
import styles from "./UsersList.module.css";

type SourceFilter = "all" | "admin" | "workflow" | "sso";

function getSeverityDot(severity: AuditEntry["severity"]): string {
  switch (severity) {
    case "success":
      return "#10B981";
    case "warning":
      return "#F59E0B";
    case "danger":
      return "#EF4444";
    default:
      return "#0284C7";
  }
}

export default function AuditLogsPanel() {
  const { locale, t } = useThemeLocale();
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [search, setSearch] = useState("");

  const dateLocale = locale === "en" ? "en-GB" : "vi-VN";

  const getSourceBadge = (source: AuditEntry["source"]) => {
    switch (source) {
      case "admin":
        return {
          label: t("Quản trị", "Admin"),
          bg: "var(--tms-primary-soft)",
          color: "var(--tms-primary-text)",
          border: "var(--tms-primary-border)",
        };
      case "workflow":
        return {
          label: t("Nghiệp vụ", "Workflow"),
          bg: "var(--tms-info-soft)",
          color: "var(--tms-info-text)",
          border: "var(--tms-info-border)",
        };
      case "sso":
        return {
          label: "SSO Keycloak",
          bg: "var(--tms-surface-muted)",
          color: "var(--tms-text-body)",
          border: "var(--tms-border-strong)",
        };
    }
  };

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetchUnifiedAuditLogs();
      setEntries(res.data || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t("Không thể tải nhật ký kiểm toán", "Unable to load audit logs"),
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((item) => {
      if (sourceFilter !== "all" && item.source !== sourceFilter) return false;
      if (!q) return true;
      return (
        item.actor.toLowerCase().includes(q) ||
        item.actionLabel.toLowerCase().includes(q) ||
        item.target.toLowerCase().includes(q) ||
        item.details.toLowerCase().includes(q)
      );
    });
  }, [entries, sourceFilter, search]);

  const counts = useMemo(() => {
    return {
      admin: entries.filter((e) => e.source === "admin").length,
      workflow: entries.filter((e) => e.source === "workflow").length,
      sso: entries.filter((e) => e.source === "sso").length,
    };
  }, [entries]);

  return (
    <div className={styles.container}>
      <div className={styles.pageHeader}>
        <div>
          <p className={styles.pageEyebrow}>
            {t("MINH BẠCH & TRUY VẾT BẢO MẬT", "SECURITY TRACEABILITY & AUDIT")}
          </p>
          <h1 className={styles.pageTitle}>
            {t("Nhật ký kiểm toán hệ thống (Audit Log)", "Unified System Audit Log")}
          </h1>
          <p className={styles.pageSubtitle}>
            {t(
              "Lưu vết tập trung mọi thao tác quản trị tài khoản, cứu hộ nhóm, phê duyệt công việc và sự kiện xác thực SSO theo trình tự thời gian.",
              "Chronological audit trail across account administration, group rescues, task approvals, and Keycloak SSO events.",
            )}
          </p>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className={styles.refreshBtn}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={loading ? styles.spinIcon : undefined}
              aria-hidden="true"
            >
              <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
              <path d="M21 3v5h-5" />
            </svg>
            <span>
              {loading
                ? t("Đang tải…", "Loading…")
                : t("Làm mới nhật ký", "Refresh Logs")}
            </span>
          </button>
        </div>
      </div>

      {error && (
        <div className={styles.errorBanner} role="alert">
          <div>
            <strong>{t("Lỗi:", "Error:")}</strong> {error}
          </div>
          <button type="button" onClick={() => void load()} className={styles.retryBtn}>
            {t("Thử lại", "Retry")}
          </button>
        </div>
      )}

      {/* Search & Filter */}
      <div className={styles.toolbarCard}>
        <div className={styles.searchBox}>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className={styles.searchIcon}
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(
              "Tra cứu theo người thực hiện, hành động, đối tượng hoặc IP…",
              "Search by actor, action, target, or IP address…",
            )}
            className={styles.searchInput}
          />
        </div>

        <div className={styles.filterChips}>
          {(
            [
              {
                id: "all",
                label: `${t("Tất cả", "All")} (${entries.length})`,
              },
              {
                id: "admin",
                label: `${t("Quản trị", "Admin")} (${counts.admin})`,
              },
              {
                id: "workflow",
                label: `${t("Nghiệp vụ", "Workflow")} (${counts.workflow})`,
              },
              {
                id: "sso",
                label: `${t("Đăng nhập SSO", "SSO Auth")} (${counts.sso})`,
              },
            ] as const
          ).map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setSourceFilter(chip.id)}
              className={sourceFilter === chip.id ? styles.chipActive : styles.chip}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {loading && entries.length === 0 ? (
        <div className={styles.tableCard}>
          <div className={styles.skeletonList}>
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className={styles.skeletonRow}>
                <span className={styles.skeletonPill} />
                <span className={styles.skeletonLineWide} />
                <span className={styles.skeletonLineMed} />
              </div>
            ))}
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className={styles.emptyState}>
          <h2>
            {t("Chưa có bản ghi nhật ký phù hợp", "No matching audit records")}
          </h2>
          <p>
            {t(
              "Không tìm thấy sự kiện nào khớp với bộ lọc hiện tại.",
              "No events match the selected filter.",
            )}
          </p>
        </div>
      ) : (
        <div className={styles.tableCard}>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">{t("Thời gian", "Timestamp")}</th>
                  <th scope="col">{t("Phân hệ", "Source")}</th>
                  <th scope="col">{t("Người thực hiện", "Actor")}</th>
                  <th scope="col">{t("Hành động", "Action")}</th>
                  <th scope="col">{t("Đối tượng", "Target")}</th>
                  <th scope="col">{t("Chi tiết ghi nhận", "Recorded Details")}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const badge = getSourceBadge(item.source);
                  return (
                    <tr key={item.id} className={styles.row}>
                      <td className={styles.dateCell}>
                        {new Date(item.timestamp).toLocaleString(dateLocale, {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </td>
                      <td>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            padding: "2px 8px",
                            borderRadius: 6,
                            fontSize: "0.75rem",
                            fontWeight: 700,
                            background: badge.bg,
                            color: badge.color,
                            border: `1px solid ${badge.border}`,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td>
                        <span
                          style={{
                            fontFamily: "var(--tms-font-mono)",
                            fontSize: "0.8rem",
                            fontWeight: 600,
                            color: "var(--tms-text)",
                          }}
                        >
                          {item.actor}
                        </span>
                      </td>
                      <td>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            fontWeight: 600,
                            fontSize: "0.84rem",
                            color: "var(--tms-text)",
                          }}
                        >
                          <span
                            style={{
                              width: 7,
                              height: 7,
                              borderRadius: "50%",
                              background: getSeverityDot(item.severity),
                              flexShrink: 0,
                            }}
                          />
                          {item.actionLabel}
                        </span>
                      </td>
                      <td
                        style={{
                          fontWeight: 600,
                          color: "var(--tms-text-body)",
                          fontSize: "0.84rem",
                        }}
                      >
                        {item.target}
                      </td>
                      <td
                        style={{
                          color: "var(--tms-text-muted)",
                          fontSize: "0.82rem",
                          maxWidth: 340,
                        }}
                      >
                        {item.details || "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
