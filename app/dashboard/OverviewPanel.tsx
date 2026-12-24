"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AdminOverviewData,
  fetchAdminOverview,
} from "@/lib/services/adminService";
import { useThemeLocale } from "@/app/components/ThemeLocaleContext";
import styles from "./UsersList.module.css";

export type AdminTabId = "overview" | "users" | "groups" | "audit";

interface OverviewPanelProps {
  onNavigateTab: (tab: AdminTabId) => void;
}

export default function OverviewPanel({ onNavigateTab }: OverviewPanelProps) {
  const { locale, t } = useThemeLocale();
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const formatActionName = (code: string): string => {
    switch (code) {
      case "USER_CREATED":
        return t("Tạo tài khoản mới", "Created new account");
      case "USER_ROLE_OR_PROFILE_UPDATED":
      case "USER_UPDATED":
        return t("Cập nhật tài khoản / quyền", "Updated account / role");
      case "USER_PASSWORD_RESET":
        return t("Đặt lại mật khẩu", "Reset password");
      case "USER_DELETED":
        return t("Xóa tài khoản", "Deleted account");
      case "GROUP_OWNER_RESCUED":
        return t("Cứu hộ Trưởng nhóm", "Rescued Group Leader");
      case "GROUP_DELETED":
        return t("Xóa nhóm làm việc", "Deleted workgroup");
      default:
        return code;
    }
  };

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetchAdminOverview();
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t("Không thể tải bảng tổng quan vận hành", "Unable to load operations overview"),
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalWork = data?.tasks.totalWorkItems || 0;
  const pct = (n: number) =>
    totalWork > 0 ? Math.max(Math.round((n / totalWork) * 100), n > 0 ? 3 : 0) : 0;

  const healthyCount = (data?.services || []).filter((s) => s.healthy).length;
  const totalServices = (data?.services || []).length || 5;
  const dateLocale = locale === "en" ? "en-GB" : "vi-VN";

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.pageHeader}>
        <div>
          <p className={styles.pageEyebrow}>
            {t("TRUNG TÂM ĐIỀU HÀNH HỆ THỐNG", "PLATFORM OPERATIONS CENTER")}
          </p>
          <h1 className={styles.pageTitle}>
            {t("Bảng tổng quan vận hành toàn nền tảng", "Platform Operations Overview")}
          </h1>
          <p className={styles.pageSubtitle}>
            {t(
              "Theo dõi thời gian thực sức khỏe các dịch vụ vi mô, quy mô nhân sự, nhóm làm việc và tiến độ công việc toàn công ty.",
              "Real-time monitoring of microservice health, workforce accounts, workgroups, and company-wide task progress.",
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
                ? t("Đang cập nhật…", "Refreshing…")
                : t("Làm mới số liệu", "Refresh Metrics")}
            </span>
          </button>
        </div>
      </div>

      {error && (
        <div className={styles.errorBanner} role="alert">
          <div>
            <strong>{t("Lỗi kết nối:", "Connection error:")}</strong> {error}
          </div>
          <button type="button" onClick={() => void load()} className={styles.retryBtn}>
            {t("Thử lại", "Retry")}
          </button>
        </div>
      )}

      {/* 4 Primary Platform KPIs */}
      <section
        className={styles.kpiGrid}
        aria-label={t("Chỉ số vận hành toàn sàn", "Platform KPIs")}
      >
        <article
          className={styles.kpiCard}
          onClick={() => onNavigateTab("users")}
          style={{ cursor: "pointer" }}
          title={t("Chuyển tới Quản lý người dùng", "Go to User Management")}
        >
          <div className={styles.kpiHeader}>
            <span>{t("Tài khoản nhân sự", "Workforce Accounts")}</span>
            <span className={`${styles.kpiIcon} ${styles.kpiIconTeal}`}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
              </svg>
            </span>
          </div>
          <strong className={styles.kpiValue}>
            {loading && !data ? "—" : data?.users.total ?? 0}
          </strong>
          <p className={styles.kpiMeta}>
            {data?.users.active ?? 0} {t("hoạt động", "active")} ·{" "}
            {data?.users.locked ?? 0} {t("tạm khóa", "locked")}
          </p>
        </article>

        <article
          className={styles.kpiCard}
          onClick={() => onNavigateTab("groups")}
          style={{ cursor: "pointer" }}
          title={t("Chuyển tới Quản lý & Cứu hộ nhóm", "Go to Groups & Rescue")}
        >
          <div className={styles.kpiHeader}>
            <span>{t("Nhóm làm việc", "Workgroups")}</span>
            <span className={`${styles.kpiIcon} ${styles.kpiIconSky}`}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </span>
          </div>
          <strong className={styles.kpiValue}>
            {loading && !data ? "—" : data?.groups.total ?? 0}
          </strong>
          <p
            className={styles.kpiMeta}
            style={{
              color:
                (data?.groups.rescueNeeded || 0) > 0
                  ? "var(--tms-warning-text)"
                  : undefined,
              fontWeight: (data?.groups.rescueNeeded || 0) > 0 ? 600 : undefined,
            }}
          >
            {(data?.groups.rescueNeeded || 0) > 0
              ? t(
                  `${data?.groups.rescueNeeded} nhóm cần cứu hộ Trưởng nhóm`,
                  `${data?.groups.rescueNeeded} groups need Leader rescue`,
                )
              : t(
                  `${data?.tasks.totalProjects ?? 0} dự án đang triển khai`,
                  `${data?.tasks.totalProjects ?? 0} active projects`,
                )}
          </p>
        </article>

        <article className={styles.kpiCard}>
          <div className={styles.kpiHeader}>
            <span>{t("Tổng khối lượng việc", "Total Work Items")}</span>
            <span className={`${styles.kpiIcon} ${styles.kpiIconGreen}`}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </span>
          </div>
          <strong className={styles.kpiValue}>
            {loading && !data ? "—" : data?.tasks.totalWorkItems ?? 0}
          </strong>
          <p className={styles.kpiMeta}>
            {data?.tasks.completedTasks ?? 0} {t("hoàn thành", "completed")} ·{" "}
            {data?.tasks.pendingApprovalTasks ?? 0} {t("chờ duyệt", "pending review")}
          </p>
        </article>

        <article className={styles.kpiCard}>
          <div className={styles.kpiHeader}>
            <span>{t("Cảnh báo trễ hạn & Tồn đọng", "Overdue & Backlog")}</span>
            <span className={`${styles.kpiIcon} ${styles.kpiIconAmber}`}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </span>
          </div>
          <strong
            className={styles.kpiValue}
            style={{
              color:
                (data?.tasks.overdueTasks || 0) > 0
                  ? "var(--tms-danger-text)"
                  : undefined,
            }}
          >
            {loading && !data ? "—" : data?.tasks.overdueTasks ?? 0}
          </strong>
          <p className={styles.kpiMeta}>
            {data?.tasks.unassignedPoolCount ?? 0} {t("việc trống người nhận", "unassigned")} ·{" "}
            {data?.tasks.pendingProposalsCount ?? 0} {t("đề xuất chờ", "pending proposals")}
          </p>
        </article>
      </section>

      {/* Microservice Health Grid */}
      <section
        style={{
          background: "var(--tms-surface)",
          border: "1px solid var(--tms-border)",
          borderRadius: 12,
          padding: "1.1rem 1.25rem",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 8,
            marginBottom: "0.9rem",
          }}
        >
          <div>
            <h2
              style={{
                fontSize: "0.98rem",
                fontWeight: 700,
                color: "var(--tms-text)",
                margin: 0,
              }}
            >
              {t(
                "Trạng thái sức khỏe các dịch vụ ngầm (Microservices)",
                "Microservices Health & Latency",
              )}
            </h2>
            <p
              style={{
                fontSize: "0.8rem",
                color: "var(--tms-text-muted)",
                margin: "2px 0 0",
              }}
            >
              {t(
                "Kiểm tra kết nối trực tiếp từ cổng Admin tới Keycloak SSO và 4 dịch vụ lõi",
                "Live connectivity probes from Admin Console to Keycloak SSO and 4 core microservices",
              )}
            </p>
          </div>
          <span
            style={{
              padding: "4px 10px",
              borderRadius: 999,
              fontSize: "0.76rem",
              fontWeight: 700,
              background:
                healthyCount === totalServices
                  ? "var(--tms-success-soft)"
                  : "var(--tms-warning-soft)",
              color:
                healthyCount === totalServices
                  ? "var(--tms-success-text)"
                  : "var(--tms-warning-text)",
              border: `1px solid ${
                healthyCount === totalServices
                  ? "var(--tms-success-border)"
                  : "var(--tms-warning-border)"
              }`,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {healthyCount}/{totalServices} {t("dịch vụ trực tuyến", "services online")}
          </span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: "0.75rem",
          }}
        >
          {(data?.services || []).map((svc) => (
            <div
              key={svc.id}
              style={{
                padding: "0.85rem 1rem",
                borderRadius: 10,
                border: `1px solid ${
                  svc.healthy ? "var(--tms-border)" : "var(--tms-danger-border)"
                }`,
                background: svc.healthy
                  ? "var(--tms-surface-subtle)"
                  : "var(--tms-danger-soft)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                <span
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: "50%",
                    background: svc.healthy ? "#10B981" : "#EF4444",
                    boxShadow: svc.healthy
                      ? "0 0 0 3px rgba(16, 185, 129, 0.16)"
                      : "0 0 0 3px rgba(239, 68, 68, 0.16)",
                    flexShrink: 0,
                  }}
                />
                <div>
                  <div
                    style={{
                      fontSize: "0.85rem",
                      fontWeight: 700,
                      color: "var(--tms-text)",
                    }}
                  >
                    {svc.name}
                  </div>
                  <div
                    style={{
                      fontSize: "0.74rem",
                      color: svc.healthy
                        ? "var(--tms-success-text)"
                        : "var(--tms-danger-text)",
                      fontWeight: 600,
                    }}
                  >
                    {svc.healthy
                      ? t("Hoạt động ổn định", "Operational")
                      : t("Mất kết nối", "Unreachable")}
                  </div>
                </div>
              </div>
              <span
                style={{
                  fontFamily: "var(--tms-font-mono)",
                  fontSize: "0.74rem",
                  fontWeight: 600,
                  color: "var(--tms-text-secondary)",
                  background: "var(--tms-surface)",
                  border: "1px solid var(--tms-border)",
                  padding: "2px 7px",
                  borderRadius: 6,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {svc.latencyMs}ms
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Two-column lower section: Work progress distribution & Recent Admin Audit */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: "1rem",
        }}
      >
        {/* Task Progress Breakdown */}
        <section
          style={{
            background: "var(--tms-surface)",
            border: "1px solid var(--tms-border)",
            borderRadius: 12,
            padding: "1.1rem 1.25rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.9rem",
          }}
        >
          <div>
            <h2
              style={{
                fontSize: "0.98rem",
                fontWeight: 700,
                color: "var(--tms-text)",
                margin: 0,
              }}
            >
              {t(
                "Phân bổ trạng thái công việc toàn hệ thống",
                "Platform-Wide Task Status Breakdown",
              )}
            </h2>
            <p
              style={{
                fontSize: "0.8rem",
                color: "var(--tms-text-muted)",
                margin: "2px 0 0",
              }}
            >
              {t(
                `Tổng hợp cả công việc dự án nhóm (${data?.tasks.totalIndividualTasks ?? 0}) và việc cá nhân (${data?.tasks.totalPersonalTasks ?? 0})`,
                `Combines group project tasks (${data?.tasks.totalIndividualTasks ?? 0}) and personal tasks (${data?.tasks.totalPersonalTasks ?? 0})`,
              )}
            </p>
          </div>

          <div
            style={{
              height: 12,
              borderRadius: 999,
              background: "var(--tms-surface-muted)",
              overflow: "hidden",
              display: "flex",
            }}
          >
            {data && totalWork > 0 && (
              <>
                <div
                  style={{
                    width: `${pct(data.tasks.completedTasks)}%`,
                    background: "#10B981",
                  }}
                  title={`${t("Hoàn thành", "Completed")}: ${data.tasks.completedTasks}`}
                />
                <div
                  style={{
                    width: `${pct(data.tasks.pendingApprovalTasks)}%`,
                    background: "#F59E0B",
                  }}
                  title={`${t("Chờ duyệt", "Pending Review")}: ${data.tasks.pendingApprovalTasks}`}
                />
                <div
                  style={{
                    width: `${pct(data.tasks.processingTasks)}%`,
                    background: "#0284C7",
                  }}
                  title={`${t("Đang thực hiện", "In Progress")}: ${data.tasks.processingTasks}`}
                />
                <div
                  style={{
                    width: `${pct(data.tasks.todoTasks)}%`,
                    background: "#94A3B8",
                  }}
                  title={`${t("Chờ xử lý", "To Do")}: ${data.tasks.todoTasks}`}
                />
              </>
            )}
          </div>

          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.65rem" }}
          >
            {[
              {
                label: t("Hoàn thành", "Completed"),
                count: data?.tasks.completedTasks ?? 0,
                dot: "#10B981",
              },
              {
                label: t("Chờ phê duyệt", "Pending Review"),
                count: data?.tasks.pendingApprovalTasks ?? 0,
                dot: "#F59E0B",
              },
              {
                label: t("Đang thực hiện", "In Progress"),
                count: data?.tasks.processingTasks ?? 0,
                dot: "#0284C7",
              },
              {
                label: t("Chờ xử lý", "To Do"),
                count: data?.tasks.todoTasks ?? 0,
                dot: "#64748B",
              },
            ].map((item) => (
              <div
                key={item.label}
                style={{
                  padding: "0.65rem 0.8rem",
                  borderRadius: 8,
                  background: "var(--tms-surface-subtle)",
                  border: "1px solid var(--tms-border)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 7,
                    fontSize: "0.82rem",
                    color: "var(--tms-text-body)",
                    fontWeight: 600,
                  }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: item.dot,
                    }}
                  />
                  {item.label}
                </span>
                <strong
                  style={{
                    fontSize: "0.95rem",
                    color: "var(--tms-text)",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {item.count}
                </strong>
              </div>
            ))}
          </div>
        </section>

        {/* Recent Admin Actions */}
        <section
          style={{
            background: "var(--tms-surface)",
            border: "1px solid var(--tms-border)",
            borderRadius: 12,
            padding: "1.1rem 1.25rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.8rem",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 8,
            }}
          >
            <div>
              <h2
                style={{
                  fontSize: "0.98rem",
                  fontWeight: 700,
                  color: "var(--tms-text)",
                  margin: 0,
                }}
              >
                {t("Thao tác quản trị gần đây", "Recent Administrative Actions")}
              </h2>
              <p
                style={{
                  fontSize: "0.8rem",
                  color: "var(--tms-text-muted)",
                  margin: "2px 0 0",
                }}
              >
                {t(
                  "Trích xuất trực tiếp từ sổ nhật ký kiểm toán hệ thống",
                  "Extracted directly from the system audit ledger",
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("audit")}
              className={styles.refreshBtn}
              style={{ minHeight: 32, padding: "0 0.7rem", fontSize: "0.78rem" }}
            >
              {t("Xem toàn bộ →", "View All →")}
            </button>
          </div>

          {!data || data.recentAdminLogs.length === 0 ? (
            <div
              style={{
                padding: "1.8rem 1rem",
                textAlign: "center",
                borderRadius: 10,
                background: "var(--tms-surface-subtle)",
                border: "1px dashed var(--tms-border-strong)",
                color: "var(--tms-text-muted)",
                fontSize: "0.84rem",
              }}
            >
              {t(
                "Chưa phát sinh thao tác quản trị nhạy cảm nào gần đây.",
                "No sensitive administrative actions recorded recently.",
              )}
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
              {data.recentAdminLogs.map((log) => (
                <div
                  key={log.id}
                  style={{
                    padding: "0.65rem 0.85rem",
                    borderRadius: 8,
                    background: "var(--tms-surface-subtle)",
                    border: "1px solid var(--tms-border)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: "0.83rem",
                        fontWeight: 700,
                        color: "var(--tms-text)",
                      }}
                    >
                      {formatActionName(log.action)}{" "}
                      {log.targetLabel && (
                        <span
                          style={{
                            fontWeight: 500,
                            color: "var(--tms-primary-text)",
                          }}
                        >
                          · {log.targetLabel}
                        </span>
                      )}
                    </div>
                    {log.details && (
                      <div
                        style={{
                          fontSize: "0.76rem",
                          color: "var(--tms-text-muted)",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        @{log.actorUsername} — {log.details}
                      </div>
                    )}
                  </div>
                  <span
                    style={{
                      fontSize: "0.74rem",
                      color: "var(--tms-text-muted)",
                      whiteSpace: "nowrap",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {new Date(log.createdAt).toLocaleString(dateLocale, {
                      hour: "2-digit",
                      minute: "2-digit",
                      day: "2-digit",
                      month: "2-digit",
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
