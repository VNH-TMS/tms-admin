"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AdminGroupItem,
  AdminGroupsResponse,
  assignGroupOwner,
  deleteAdminGroup,
  fetchAdminGroups,
} from "@/lib/services/adminService";
import { useThemeLocale } from "@/app/components/ThemeLocaleContext";
import modalStyles from "./UserEditModal.module.css";
import styles from "./UsersList.module.css";

export default function GroupsAdminPanel() {
  const { locale, t } = useThemeLocale();
  const [payload, setPayload] = useState<AdminGroupsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "rescue">("all");

  const [rescuingGroup, setRescuingGroup] = useState<AdminGroupItem | null>(null);
  const [selectedNewOwnerId, setSelectedNewOwnerId] = useState("");
  const [submittingOwner, setSubmittingOwner] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const dateLocale = locale === "en" ? "en-GB" : "vi-VN";

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetchAdminGroups();
      setPayload(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t("Không thể tải danh sách nhóm làm việc", "Unable to load workgroups"),
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4500);
    return () => clearTimeout(timer);
  }, [notice]);

  const filteredGroups = useMemo(() => {
    const list = payload?.data || [];
    const q = search.trim().toLowerCase();
    return list.filter((g) => {
      if (filterMode === "rescue" && !g.needsRescue) return false;
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        g.ownerUsername.toLowerCase().includes(q) ||
        g.ownerFullName.toLowerCase().includes(q)
      );
    });
  }, [payload, search, filterMode]);

  const openRescueModal = (group: AdminGroupItem) => {
    setRescuingGroup(group);
    const firstCandidate =
      group.members.find((m) => m.userId !== group.ownerId && m.enabled)?.userId ||
      payload?.availableUsers.find((u) => u.id !== group.ownerId)?.id ||
      "";
    setSelectedNewOwnerId(firstCandidate);
    setModalError(null);
  };

  const handleAssignOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescuingGroup || !selectedNewOwnerId) return;

    const chosenUser =
      payload?.availableUsers.find((u) => u.id === selectedNewOwnerId) ||
      rescuingGroup.members.find((m) => m.userId === selectedNewOwnerId);

    const chosenUsername = chosenUser?.username || "";

    try {
      setSubmittingOwner(true);
      setModalError(null);
      const res = await assignGroupOwner(rescuingGroup.id, {
        newOwnerId: selectedNewOwnerId,
        newOwnerUsername: chosenUsername,
      });
      setRescuingGroup(null);
      setNotice(
        res.message ||
          t(
            `Đã chỉ định Trưởng nhóm mới cho "${rescuingGroup.name}".`,
            `Assigned new Group Leader for "${rescuingGroup.name}".`,
          ),
      );
      await load();
    } catch (err) {
      setModalError(
        err instanceof Error
          ? err.message
          : t("Không thể gán quyền Trưởng nhóm", "Unable to assign Group Leader"),
      );
    } finally {
      setSubmittingOwner(false);
    }
  };

  const handleDeleteGroup = async (group: AdminGroupItem) => {
    try {
      setDeletingId(group.id);
      setError(null);
      await deleteAdminGroup(group.id);
      setConfirmDeleteId(null);
      setNotice(
        t(
          `Đã xóa nhóm "${group.name}" khỏi hệ thống.`,
          `Deleted workgroup "${group.name}" from the system.`,
        ),
      );
      await load();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t("Không thể xóa nhóm làm việc", "Unable to delete workgroup"),
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.pageHeader}>
        <div>
          <p className={styles.pageEyebrow}>
            {t("ĐIỀU PHỐI TỔ CHỨC & CỨU HỘ NHÓM", "ORGANIZATION GOVERNANCE & GROUP RESCUE")}
          </p>
          <h1 className={styles.pageTitle}>
            {t("Quản lý Nhóm làm việc toàn hệ thống", "Platform-Wide Workgroup Governance")}
          </h1>
          <p className={styles.pageSubtitle}>
            {t(
              "Giám sát toàn bộ các nhóm dự án, cứu hộ chỉ định Trưởng nhóm mới khi nhân sự cũ nghỉ việc và dọn dẹp các nhóm không còn hoạt động.",
              "Supervise all project groups, rescue groups by assigning a new Leader when owners depart, and clean up inactive groups.",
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
              {loading ? t("Đang tải…", "Loading…") : t("Làm mới", "Refresh")}
            </span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <section
        className={styles.kpiGrid}
        aria-label={t("Thống kê nhóm làm việc", "Workgroup statistics")}
      >
        <article className={styles.kpiCard}>
          <div className={styles.kpiHeader}>
            <span>{t("Tổng nhóm hoạt động", "Total Active Groups")}</span>
            <span className={`${styles.kpiIcon} ${styles.kpiIconTeal}`}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
              </svg>
            </span>
          </div>
          <strong className={styles.kpiValue}>{payload?.totalGroups ?? 0}</strong>
          <p className={styles.kpiMeta}>
            {t("Toàn bộ không gian làm việc", "Across entire workspace")}
          </p>
        </article>

        <article className={styles.kpiCard}>
          <div className={styles.kpiHeader}>
            <span>{t("Lượt thành viên tham gia", "Total Memberships")}</span>
            <span className={`${styles.kpiIcon} ${styles.kpiIconGreen}`}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </span>
          </div>
          <strong className={styles.kpiValue}>
            {payload?.totalActiveMemberships ?? 0}
          </strong>
          <p className={styles.kpiMeta}>
            {t("Thành viên đang gắn trong các nhóm", "Members enrolled across groups")}
          </p>
        </article>

        <article className={styles.kpiCard}>
          <div className={styles.kpiHeader}>
            <span>{t("Cần cứu hộ Trưởng nhóm", "Leader Rescue Needed")}</span>
            <span className={`${styles.kpiIcon} ${styles.kpiIconAmber}`}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </span>
          </div>
          <strong
            className={styles.kpiValue}
            style={{
              color:
                (payload?.rescueNeededCount || 0) > 0
                  ? "var(--tms-warning-text)"
                  : undefined,
            }}
          >
            {payload?.rescueNeededCount ?? 0}
          </strong>
          <p className={styles.kpiMeta}>
            {t("Trưởng nhóm bị khóa hoặc đã xóa", "Leader account locked or deleted")}
          </p>
        </article>

        <article className={styles.kpiCard}>
          <div className={styles.kpiHeader}>
            <span>{t("Lời mời đang chờ", "Pending Invitations")}</span>
            <span className={`${styles.kpiIcon} ${styles.kpiIconSky}`}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                <polyline points="22,6 12,13 2,6" />
              </svg>
            </span>
          </div>
          <strong className={styles.kpiValue}>
            {payload?.pendingInvitationsCount ?? 0}
          </strong>
          <p className={styles.kpiMeta}>
            {t("Lời mời vào nhóm chưa phản hồi", "Unanswered group invitations")}
          </p>
        </article>
      </section>

      {notice && (
        <div className={styles.noticeBanner} role="status">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className={styles.bannerClose}
            aria-label={t("Đóng thông báo", "Dismiss notice")}
          >
            ✕
          </button>
        </div>
      )}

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
              "Tìm theo tên nhóm hoặc Trưởng nhóm…",
              "Search by group name or Group Leader…",
            )}
            className={styles.searchInput}
          />
        </div>

        <div className={styles.filterChips}>
          <button
            type="button"
            onClick={() => setFilterMode("all")}
            className={filterMode === "all" ? styles.chipActive : styles.chip}
          >
            {t("Tất cả nhóm", "All Groups")} ({payload?.data.length ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode("rescue")}
            className={filterMode === "rescue" ? styles.chipActive : styles.chip}
          >
            {t("Cần cứu hộ Trưởng nhóm", "Needs Rescue")} ({payload?.rescueNeededCount ?? 0})
          </button>
        </div>
      </div>

      {/* Groups Table */}
      {loading && !payload ? (
        <div className={styles.tableCard}>
          <div className={styles.skeletonList}>
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className={styles.skeletonRow}>
                <span className={styles.skeletonAvatar} />
                <span className={styles.skeletonLineWide} />
                <span className={styles.skeletonLineMed} />
                <span className={styles.skeletonPill} />
              </div>
            ))}
          </div>
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className={styles.emptyState}>
          <h2>
            {t("Không có nhóm làm việc nào phù hợp", "No matching workgroups")}
          </h2>
          <p>
            {filterMode === "rescue"
              ? t(
                  "Tất cả các nhóm hiện tại đều có Trưởng nhóm đang hoạt động ổn định.",
                  "All current groups have an active Group Leader.",
                )
              : t(
                  "Không tìm thấy nhóm khớp với từ khóa tìm kiếm.",
                  "No groups match your search query.",
                )}
          </p>
        </div>
      ) : (
        <div className={styles.tableCard}>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">{t("Nhóm làm việc", "Workgroup")}</th>
                  <th scope="col">{t("Trưởng nhóm hiện tại", "Current Leader")}</th>
                  <th scope="col">{t("Thành viên", "Members")}</th>
                  <th scope="col">{t("Dự án & Công việc", "Projects & Tasks")}</th>
                  <th scope="col">{t("Ngày tạo", "Created")}</th>
                  <th scope="col" className={styles.thActions}>
                    {t("Thao tác Quản trị", "Admin Actions")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredGroups.map((group) => (
                  <tr key={group.id} className={styles.row}>
                    <td>
                      <div className={styles.userCell}>
                        <span className={styles.userCellAvatar}>
                          {(group.name.trim().charAt(0) || "G").toUpperCase()}
                        </span>
                        <div className={styles.userCellInfo}>
                          <span className={styles.userFullName}>{group.name}</span>
                          {group.description && (
                            <span className={styles.userHandle}>
                              {group.description}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td>
                      <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                        <span
                          style={{
                            fontWeight: 600,
                            color: "var(--tms-text)",
                            fontSize: "0.86rem",
                          }}
                        >
                          {group.ownerFullName}{" "}
                          <span
                            style={{
                              color: "var(--tms-text-muted)",
                              fontWeight: 500,
                            }}
                          >
                            (@{group.ownerUsername})
                          </span>
                        </span>
                        {group.needsRescue ? (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              width: "fit-content",
                              padding: "2px 8px",
                              borderRadius: 999,
                              background: "var(--tms-warning-soft)",
                              color: "var(--tms-warning-text)",
                              border: "1px solid var(--tms-warning-border)",
                              fontSize: "0.73rem",
                              fontWeight: 700,
                            }}
                          >
                            ⚠{" "}
                            {t(
                              "Trưởng nhóm bị khóa / đã xóa — Cần cứu hộ",
                              "Leader locked / deleted — Rescue needed",
                            )}
                          </span>
                        ) : (
                          <span
                            style={{
                              fontSize: "0.75rem",
                              color: "var(--tms-success-text)",
                              fontWeight: 600,
                            }}
                          >
                            ● {t("Đang phụ trách bình thường", "Active Leader")}
                          </span>
                        )}
                      </div>
                    </td>

                    <td>
                      <span
                        style={{
                          fontWeight: 700,
                          color: "var(--tms-text)",
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {group.memberCount} {t("người", "members")}
                      </span>
                    </td>

                    <td>
                      <div
                        style={{
                          fontSize: "0.82rem",
                          color: "var(--tms-text-body)",
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        <strong>{group.stats.projects}</strong>{" "}
                        {t("dự án", "projects")} ·{" "}
                        <strong>{group.stats.tasks}</strong> {t("việc", "tasks")} (
                        <span
                          style={{
                            color: "var(--tms-success-text)",
                            fontWeight: 600,
                          }}
                        >
                          {group.stats.completed} {t("xong", "done")}
                        </span>
                        {group.stats.overdue > 0 && (
                          <>
                            {" · "}
                            <span
                              style={{
                                color: "var(--tms-danger-text)",
                                fontWeight: 600,
                              }}
                            >
                              {group.stats.overdue} {t("trễ hạn", "overdue")}
                            </span>
                          </>
                        )}
                        )
                      </div>
                    </td>

                    <td className={styles.dateCell}>
                      {new Date(group.createdAt).toLocaleDateString(dateLocale)}
                    </td>

                    <td className={styles.actionsCell}>
                      <div className={styles.rowActions}>
                        <button
                          type="button"
                          className={styles.actionBtn}
                          onClick={() => openRescueModal(group)}
                          style={
                            group.needsRescue
                              ? {
                                  background: "var(--tms-warning-soft)",
                                  borderColor: "var(--tms-warning-border)",
                                  color: "var(--tms-warning-text)",
                                }
                              : undefined
                          }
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
                          >
                            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                            <circle cx="9" cy="7" r="4" />
                            <polyline points="16 11 18 13 22 9" />
                          </svg>
                          <span className={styles.actionLabel}>
                            {group.needsRescue
                              ? t("Cứu hộ nhóm", "Rescue Group")
                              : t("Đổi Trưởng nhóm", "Change Leader")}
                          </span>
                        </button>

                        {confirmDeleteId === group.id ? (
                          <>
                            <button
                              type="button"
                              className={styles.actionBtn}
                              disabled={deletingId === group.id}
                              onClick={() => void handleDeleteGroup(group)}
                              style={{
                                background: "#DC2626",
                                borderColor: "#DC2626",
                                color: "#FFFFFF",
                              }}
                            >
                              {deletingId === group.id
                                ? t("Đang xóa…", "Deleting…")
                                : t("Xác nhận xóa?", "Confirm delete?")}
                            </button>
                            <button
                              type="button"
                              className={styles.actionBtn}
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              {t("Hủy", "Cancel")}
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className={`${styles.actionBtn} ${styles.deleteBtn}`}
                            onClick={() => setConfirmDeleteId(group.id)}
                            title={t(`Xóa nhóm ${group.name}`, `Delete group ${group.name}`)}
                            aria-label={t(`Xóa nhóm ${group.name}`, `Delete group ${group.name}`)}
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
                            >
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Rescue / Reassign Group Owner Modal */}
      {rescuingGroup && (
        <div
          className={modalStyles.overlay}
          onClick={() => !submittingOwner && setRescuingGroup(null)}
        >
          <div
            className={modalStyles.modal}
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={modalStyles.header}>
              <div>
                <h2>
                  {t("Chỉ định Trưởng nhóm mới", "Assign New Group Leader")}
                </h2>
                <p className={modalStyles.subHandle}>
                  {t("Nhóm:", "Group:")} {rescuingGroup.name}
                </p>
              </div>
              <button
                type="button"
                className={modalStyles.closeBtn}
                onClick={() => !submittingOwner && setRescuingGroup(null)}
                aria-label={t("Đóng hộp thoại", "Close dialog")}
              >
                ✕
              </button>
            </div>

            {modalError && (
              <div className={modalStyles.error} role="alert">
                {modalError}
              </div>
            )}

            <form onSubmit={handleAssignOwner} className={modalStyles.form}>
              <div
                style={{
                  padding: "0.75rem 0.9rem",
                  borderRadius: 8,
                  background: "var(--tms-surface-subtle)",
                  border: "1px solid var(--tms-border)",
                  fontSize: "0.83rem",
                  color: "var(--tms-text-body)",
                  lineHeight: 1.5,
                }}
              >
                {t("Trưởng nhóm hiện tại:", "Current Leader:")}{" "}
                <strong>
                  {rescuingGroup.ownerFullName} (@{rescuingGroup.ownerUsername})
                </strong>
                .{" "}
                {t(
                  "Khi chuyển giao, toàn bộ quyền duyệt công việc và quản lý dự án của nhóm này sẽ tự động đồng bộ sang Trưởng nhóm mới.",
                  "Upon transfer, all task approval and project management permissions in this group automatically sync to the new Leader.",
                )}
              </div>

              <div className={modalStyles.formGroup}>
                <label htmlFor="rescue-owner-select">
                  {t("Chọn Trưởng nhóm mới *", "Select New Group Leader *")}
                </label>
                <select
                  id="rescue-owner-select"
                  value={selectedNewOwnerId}
                  onChange={(e) => setSelectedNewOwnerId(e.target.value)}
                  required
                >
                  <option value="">
                    {t("-- Chọn tài khoản đảm nhận --", "-- Select an account --")}
                  </option>
                  {rescuingGroup.members.filter((m) => m.enabled).length > 0 && (
                    <optgroup
                      label={t(
                        "Thành viên đang có sẵn trong nhóm",
                        "Existing Active Group Members",
                      )}
                    >
                      {rescuingGroup.members
                        .filter((m) => m.enabled)
                        .map((m) => (
                          <option key={`mem-${m.userId}`} value={m.userId}>
                            {m.fullName} (@{m.username}){" "}
                            {m.userId === rescuingGroup.ownerId
                              ? t("— Hiện tại", "— Current")
                              : ""}
                          </option>
                        ))}
                    </optgroup>
                  )}
                  <optgroup
                    label={t(
                      "Tài khoản khác trên toàn hệ thống",
                      "Other Active Platform Accounts",
                    )}
                  >
                    {(payload?.availableUsers || [])
                      .filter(
                        (u) => !rescuingGroup.members.some((m) => m.userId === u.id),
                      )
                      .map((u) => (
                        <option key={`usr-${u.id}`} value={u.id}>
                          {u.fullName} (@{u.username}){" "}
                          {t("— Sẽ tự động thêm vào nhóm", "— Auto-added to group")}
                        </option>
                      ))}
                  </optgroup>
                </select>
                <span className={modalStyles.fieldHint}>
                  {t(
                    "Có thể chọn thành viên có sẵn trong nhóm hoặc chỉ định bất kỳ nhân sự đang hoạt động nào trên hệ thống để tiếp quản nhóm.",
                    "You can pick an existing group member or assign any active platform user to take over the group.",
                  )}
                </span>
              </div>

              <div className={modalStyles.actions}>
                <button
                  type="button"
                  onClick={() => setRescuingGroup(null)}
                  className={modalStyles.cancelBtn}
                  disabled={submittingOwner}
                >
                  {t("Hủy bỏ", "Cancel")}
                </button>
                <button
                  type="submit"
                  className={modalStyles.saveBtn}
                  disabled={submittingOwner || !selectedNewOwnerId}
                >
                  {submittingOwner
                    ? t("Đang bàn giao…", "Transferring…")
                    : t("Xác nhận gán Trưởng nhóm", "Confirm New Leader")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
