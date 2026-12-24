"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AuditEntry, fetchUnifiedAuditLogs } from "@/lib/services/adminService";
import styles from "./UsersList.module.css";

type SourceFilter = "all" | "admin" | "workflow" | "sso";

function getSourceBadge(source: AuditEntry["source"]): {
  label: string;
  bg: string;
  color: string;
  border: string;
} {
  switch (source) {
    case "admin":
      return {
        label: "Quản trị",
        bg: "#F0FDFA",
        color: "#0F766E",
        border: "#99F6E4",
      };
    case "workflow":
      return {
        label: "Nghiệp vụ",
        bg: "#F0F9FF",
        color: "#0369A1",
        border: "#BAE6FD",
      };
    case "sso":
      return {
        label: "SSO Keycloak",
        bg: "#F8FAFC",
        color: "#334155",
        border: "#CBD5E1",
      };
  }
}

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
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetchUnifiedAuditLogs();
      setEntries(res.data || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể tải nhật ký kiểm toán",
      );
    } finally {
      setLoading(false);
    }
  }, []);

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
          <p className={styles.pageEyebrow}>MINH BẠCH &amp; TRUY VẾT BẢO MẬT</p>
          <h1 className={styles.pageTitle}>Nhật ký kiểm toán hệ thống (Audit Log)</h1>
          <p className={styles.pageSubtitle}>
            Lưu vết tập trung mọi thao tác quản trị tài khoản, cứu hộ nhóm, phê duyệt công việc và
            sự kiện xác thực SSO theo trình tự thời gian.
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
            <span>{loading ? "Đang tải…" : "Làm mới nhật ký"}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className={styles.errorBanner} role="alert">
          <div>
            <strong>Lỗi:</strong> {error}
          </div>
          <button type="button" onClick={() => void load()} className={styles.retryBtn}>
            Thử lại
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
            placeholder="Tra cứu theo người thực hiện, hành động, đối tượng hoặc IP…"
            className={styles.searchInput}
          />
        </div>

        <div className={styles.filterChips}>
          {(
            [
              { id: "all", label: `Tất cả (${entries.length})` },
              { id: "admin", label: `Quản trị (${counts.admin})` },
              { id: "workflow", label: `Nghiệp vụ (${counts.workflow})` },
              { id: "sso", label: `Đăng nhập SSO (${counts.sso})` },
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
          <h2>Chưa có bản ghi nhật ký phù hợp</h2>
          <p>Không tìm thấy sự kiện nào khớp với bộ lọc hiện tại.</p>
        </div>
      ) : (
        <div className={styles.tableCard}>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Thời gian</th>
                  <th scope="col">Phân hệ</th>
                  <th scope="col">Người thực hiện</th>
                  <th scope="col">Hành động</th>
                  <th scope="col">Đối tượng</th>
                  <th scope="col">Chi tiết ghi nhận</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const badge = getSourceBadge(item.source);
                  return (
                    <tr key={item.id} className={styles.row}>
                      <td className={styles.dateCell}>
                        {new Date(item.timestamp).toLocaleString("vi-VN", {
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
                            color: "#0F172A",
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
                            color: "#0F172A",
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
                      <td style={{ fontWeight: 600, color: "#334155", fontSize: "0.84rem" }}>
                        {item.target}
                      </td>
                      <td style={{ color: "#64748B", fontSize: "0.82rem", maxWidth: 340 }}>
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
