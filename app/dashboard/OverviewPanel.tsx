"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AdminOverviewData,
  fetchAdminOverview,
} from "@/lib/services/adminService";
import styles from "./UsersList.module.css";

export type AdminTabId = "overview" | "users" | "groups" | "audit";

interface OverviewPanelProps {
  onNavigateTab: (tab: AdminTabId) => void;
}

function formatActionName(code: string): string {
  switch (code) {
    case "USER_CREATED":
      return "Tạo tài khoản mới";
    case "USER_ROLE_OR_PROFILE_UPDATED":
    case "USER_UPDATED":
      return "Cập nhật tài khoản / quyền";
    case "USER_PASSWORD_RESET":
      return "Đặt lại mật khẩu";
    case "USER_DELETED":
      return "Xóa tài khoản";
    case "GROUP_OWNER_RESCUED":
      return "Cứu hộ Trưởng nhóm";
    case "GROUP_DELETED":
      return "Xóa nhóm làm việc";
    default:
      return code;
  }
}

export default function OverviewPanel({ onNavigateTab }: OverviewPanelProps) {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
          : "Không thể tải bảng tổng quan vận hành",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const totalWork = data?.tasks.totalWorkItems || 0;
  const pct = (n: number) =>
    totalWork > 0 ? Math.max(Math.round((n / totalWork) * 100), n > 0 ? 3 : 0) : 0;

  const healthyCount = (data?.services || []).filter((s) => s.healthy).length;
  const totalServices = (data?.services || []).length || 5;

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.pageHeader}>
        <div>
          <p className={styles.pageEyebrow}>TRUNG TÂM ĐIỀU HÀNH HỆ THỐNG</p>
          <h1 className={styles.pageTitle}>Bảng tổng quan vận hành toàn nền tảng</h1>
          <p className={styles.pageSubtitle}>
            Theo dõi thời gian thực sức khỏe các dịch vụ vi mô, quy mô nhân sự, nhóm làm việc và
            tiến độ công việc toàn công ty.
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
            <span>{loading ? "Đang cập nhật…" : "Làm mới số liệu"}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className={styles.errorBanner} role="alert">
          <div>
            <strong>Lỗi kết nối:</strong> {error}
          </div>
          <button type="button" onClick={() => void load()} className={styles.retryBtn}>
            Thử lại
          </button>
        </div>
      )}

      {/* 4 Primary Platform KPIs */}
      <section className={styles.kpiGrid} aria-label="Chỉ số vận hành toàn sàn">
        <article
          className={styles.kpiCard}
          onClick={() => onNavigateTab("users")}
          style={{ cursor: "pointer" }}
          title="Chuyển tới Quản lý người dùng"
        >
          <div className={styles.kpiHeader}>
            <span>Tài khoản nhân sự</span>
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
            {data?.users.active ?? 0} hoạt động · {data?.users.locked ?? 0} tạm khóa
          </p>
        </article>

        <article
          className={styles.kpiCard}
          onClick={() => onNavigateTab("groups")}
          style={{ cursor: "pointer" }}
          title="Chuyển tới Quản lý & Cứu hộ nhóm"
        >
          <div className={styles.kpiHeader}>
            <span>Nhóm làm việc</span>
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
              color: (data?.groups.rescueNeeded || 0) > 0 ? "#D97706" : undefined,
              fontWeight: (data?.groups.rescueNeeded || 0) > 0 ? 600 : undefined,
            }}
          >
            {(data?.groups.rescueNeeded || 0) > 0
              ? `${data?.groups.rescueNeeded} nhóm cần cứu hộ Trưởng nhóm`
              : `${data?.tasks.totalProjects ?? 0} dự án đang triển khai`}
          </p>
        </article>

        <article className={styles.kpiCard}>
          <div className={styles.kpiHeader}>
            <span>Tổng khối lượng việc</span>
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
            {data?.tasks.completedTasks ?? 0} hoàn thành ·{" "}
            {data?.tasks.pendingApprovalTasks ?? 0} chờ duyệt
          </p>
        </article>

        <article className={styles.kpiCard}>
          <div className={styles.kpiHeader}>
            <span>Cảnh báo trễ hạn &amp; Tồn đọng</span>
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
              color: (data?.tasks.overdueTasks || 0) > 0 ? "#DC2626" : undefined,
            }}
          >
            {loading && !data ? "—" : data?.tasks.overdueTasks ?? 0}
          </strong>
          <p className={styles.kpiMeta}>
            {data?.tasks.unassignedPoolCount ?? 0} việc trống người nhận ·{" "}
            {data?.tasks.pendingProposalsCount ?? 0} đề xuất chờ
          </p>
        </article>
      </section>

      {/* Microservice Health Grid */}
      <section
        style={{
          background: "#FFFFFF",
          border: "1px solid #E2E8F0",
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
            <h2 style={{ fontSize: "0.98rem", fontWeight: 700, color: "#0F172A", margin: 0 }}>
              Trạng thái sức khỏe các dịch vụ ngầm (Microservices)
            </h2>
            <p style={{ fontSize: "0.8rem", color: "#64748B", margin: "2px 0 0" }}>
              Kiểm tra kết nối trực tiếp từ cổng Admin tới Keycloak SSO và 4 dịch vụ lõi
            </p>
          </div>
          <span
            style={{
              padding: "4px 10px",
              borderRadius: 999,
              fontSize: "0.76rem",
              fontWeight: 700,
              background: healthyCount === totalServices ? "#ECFDF5" : "#FFFBEB",
              color: healthyCount === totalServices ? "#047857" : "#B45309",
              border: `1px solid ${healthyCount === totalServices ? "#A7F3D0" : "#FDE68A"}`,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {healthyCount}/{totalServices} dịch vụ trực tuyến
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
                border: `1px solid ${svc.healthy ? "#E2E8F0" : "#FECACA"}`,
                background: svc.healthy ? "#F8FAFC" : "#FEF2F2",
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
                  <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "#0F172A" }}>
                    {svc.name}
                  </div>
                  <div style={{ fontSize: "0.74rem", color: svc.healthy ? "#059669" : "#DC2626", fontWeight: 600 }}>
                    {svc.healthy ? "Hoạt động ổn định" : "Mất kết nối"}
                  </div>
                </div>
              </div>
              <span
                style={{
                  fontFamily: "var(--tms-font-mono)",
                  fontSize: "0.74rem",
                  fontWeight: 600,
                  color: "#475569",
                  background: "#FFFFFF",
                  border: "1px solid #E2E8F0",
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
            background: "#FFFFFF",
            border: "1px solid #E2E8F0",
            borderRadius: 12,
            padding: "1.1rem 1.25rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.9rem",
          }}
        >
          <div>
            <h2 style={{ fontSize: "0.98rem", fontWeight: 700, color: "#0F172A", margin: 0 }}>
              Phân bổ trạng thái công việc toàn hệ thống
            </h2>
            <p style={{ fontSize: "0.8rem", color: "#64748B", margin: "2px 0 0" }}>
              Tổng hợp cả công việc dự án nhóm ({data?.tasks.totalIndividualTasks ?? 0}) và việc cá nhân ({data?.tasks.totalPersonalTasks ?? 0})
            </p>
          </div>

          <div
            style={{
              height: 12,
              borderRadius: 999,
              background: "#F1F5F9",
              overflow: "hidden",
              display: "flex",
            }}
          >
            {data && totalWork > 0 && (
              <>
                <div
                  style={{ width: `${pct(data.tasks.completedTasks)}%`, background: "#059669" }}
                  title={`Hoàn thành: ${data.tasks.completedTasks}`}
                />
                <div
                  style={{ width: `${pct(data.tasks.pendingApprovalTasks)}%`, background: "#D97706" }}
                  title={`Chờ duyệt: ${data.tasks.pendingApprovalTasks}`}
                />
                <div
                  style={{ width: `${pct(data.tasks.processingTasks)}%`, background: "#0284C7" }}
                  title={`Đang thực hiện: ${data.tasks.processingTasks}`}
                />
                <div
                  style={{ width: `${pct(data.tasks.todoTasks)}%`, background: "#94A3B8" }}
                  title={`Chờ xử lý: ${data.tasks.todoTasks}`}
                />
              </>
            )}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.65rem" }}>
            {[
              { label: "Hoàn thành", count: data?.tasks.completedTasks ?? 0, dot: "#059669" },
              { label: "Chờ phê duyệt", count: data?.tasks.pendingApprovalTasks ?? 0, dot: "#D97706" },
              { label: "Đang thực hiện", count: data?.tasks.processingTasks ?? 0, dot: "#0284C7" },
              { label: "Chờ xử lý", count: data?.tasks.todoTasks ?? 0, dot: "#64748B" },
            ].map((item) => (
              <div
                key={item.label}
                style={{
                  padding: "0.65rem 0.8rem",
                  borderRadius: 8,
                  background: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: "0.82rem", color: "#334155", fontWeight: 600 }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: item.dot }} />
                  {item.label}
                </span>
                <strong style={{ fontSize: "0.95rem", color: "#0F172A", fontVariantNumeric: "tabular-nums" }}>
                  {item.count}
                </strong>
              </div>
            ))}
          </div>
        </section>

        {/* Recent Admin Actions */}
        <section
          style={{
            background: "#FFFFFF",
            border: "1px solid #E2E8F0",
            borderRadius: 12,
            padding: "1.1rem 1.25rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.8rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <div>
              <h2 style={{ fontSize: "0.98rem", fontWeight: 700, color: "#0F172A", margin: 0 }}>
                Thao tác quản trị gần đây
              </h2>
              <p style={{ fontSize: "0.8rem", color: "#64748B", margin: "2px 0 0" }}>
                Trích xuất trực tiếp từ sổ nhật ký kiểm toán hệ thống
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("audit")}
              className={styles.refreshBtn}
              style={{ minHeight: 32, padding: "0 0.7rem", fontSize: "0.78rem" }}
            >
              Xem toàn bộ →
            </button>
          </div>

          {!data || data.recentAdminLogs.length === 0 ? (
            <div
              style={{
                padding: "1.8rem 1rem",
                textAlign: "center",
                borderRadius: 10,
                background: "#F8FAFC",
                border: "1px dashed #CBD5E1",
                color: "#64748B",
                fontSize: "0.84rem",
              }}
            >
              Chưa phát sinh thao tác quản trị nhạy cảm nào gần đây.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
              {data.recentAdminLogs.map((log) => (
                <div
                  key={log.id}
                  style={{
                    padding: "0.65rem 0.85rem",
                    borderRadius: 8,
                    background: "#F8FAFC",
                    border: "1px solid #E2E8F0",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: "0.83rem", fontWeight: 700, color: "#0F172A" }}>
                      {formatActionName(log.action)}{" "}
                      {log.targetLabel && (
                        <span style={{ fontWeight: 500, color: "#0F766E" }}>
                          · {log.targetLabel}
                        </span>
                      )}
                    </div>
                    {log.details && (
                      <div
                        style={{
                          fontSize: "0.76rem",
                          color: "#64748B",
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
                      color: "#64748B",
                      whiteSpace: "nowrap",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {new Date(log.createdAt).toLocaleString("vi-VN", {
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
