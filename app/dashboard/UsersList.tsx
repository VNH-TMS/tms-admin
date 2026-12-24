"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  createUser,
  deleteUser,
  fetchUsers,
  resetUserPassword,
  updateUser,
  User,
  UserListResponse,
  UserRole,
} from "@/lib/services/userService";
import { useThemeLocale } from "@/app/components/ThemeLocaleContext";
import UserEditModal from "./UserEditModal";
import UserCreateModal from "./UserCreateModal";
import PasswordResetModal from "./PasswordResetModal";
import DeleteConfirmDialog from "./DeleteConfirmDialog";
import styles from "./UsersList.module.css";

type FilterChip =
  | "all"
  | "admin"
  | "manager"
  | "operator"
  | "user"
  | "active"
  | "inactive";

function getInitials(fullName: string, email: string): string {
  const source = (fullName || email || "U").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    const first = parts[0]?.charAt(0) ?? "";
    const last = parts[parts.length - 1]?.charAt(0) ?? "";
    return `${first}${last}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

interface UsersListProps {
  currentUserId?: string;
  currentUserRole?: "tms-admin" | "tms-manager";
}

export default function UsersList({
  currentUserId = "",
  currentUserRole = "tms-manager",
}: UsersListProps) {
  const { locale, t } = useThemeLocale();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [limit, setLimit] = useState(20);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<FilterChip>("all");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [resettingUser, setResettingUser] = useState<User | null>(null);
  const [deletingUser, setDeletingUser] = useState<User | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const isCallerTopAdmin = currentUserRole === "tms-admin";
  const dateLocale = locale === "en" ? "en-GB" : "vi-VN";

  const filterChips: Array<{ id: FilterChip; label: string }> = [
    { id: "all", label: t("Tất cả", "All") },
    { id: "active", label: t("Đang hoạt động", "Active") },
    { id: "inactive", label: t("Tạm khóa", "Locked") },
    { id: "admin", label: "Admin" },
    { id: "manager", label: "Manager" },
    { id: "operator", label: t("Điều hành", "Operator") },
    { id: "user", label: t("Nhân sự", "Staff") },
  ];

  const getRoleMeta = (role: string): { label: string; className: string } => {
    switch (role) {
      case "tms-admin":
        return { label: "Admin", className: styles.roleAdmin };
      case "tms-manager":
        return { label: "Manager", className: styles.roleManager };
      case "tms-operator":
        return {
          label: t("Điều hành", "Operator"),
          className: styles.roleOperator,
        };
      default:
        return { label: t("Nhân sự", "Staff"), className: styles.roleUser };
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 280);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4500);
    return () => clearTimeout(timer);
  }, [notice]);

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response: UserListResponse = await fetchUsers(
        page,
        limit,
        debouncedSearch || undefined,
      );
      setUsers(response.data);
      setTotal(response.total);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t("Không thể tải danh sách người dùng", "Unable to load users"),
      );
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, t]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      switch (activeFilter) {
        case "active":
          return u.is_active;
        case "inactive":
          return !u.is_active;
        case "admin":
          return u.keycloak_role === "tms-admin";
        case "manager":
          return u.keycloak_role === "tms-manager";
        case "operator":
          return u.keycloak_role === "tms-operator";
        case "user":
          return u.keycloak_role === "tms-user";
        default:
          return true;
      }
    });
  }, [users, activeFilter]);

  const stats = useMemo(() => {
    const activeCount = users.filter((u) => u.is_active).length;
    const inactiveCount = users.length - activeCount;
    const privilegedCount = users.filter(
      (u) =>
        u.keycloak_role === "tms-admin" ||
        u.keycloak_role === "tms-manager" ||
        u.keycloak_role === "tms-operator",
    ).length;
    return { activeCount, inactiveCount, privilegedCount };
  }, [users]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const handleCreateUser = async (payload: {
    username: string;
    email: string;
    firstName?: string;
    lastName?: string;
    password: string;
    temporaryPassword: boolean;
    role: UserRole;
  }) => {
    try {
      setActionLoading(true);
      const created = await createUser(payload);
      setShowCreateModal(false);
      setNotice(
        t(
          `Đã khởi tạo tài khoản "@${created.username || payload.username}" thành công.`,
          `Created account "@${created.username || payload.username}" successfully.`,
        ),
      );
      await loadUsers();
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveUser = async (
    userId: string,
    data: {
      firstName?: string;
      lastName?: string;
      email?: string;
      enabled?: boolean;
      role?: UserRole;
    },
  ) => {
    try {
      setActionLoading(true);
      const updatedUser = await updateUser(userId, data);
      setUsers((prev) => prev.map((u) => (u.id === userId ? updatedUser : u)));
      setEditingUser(null);
      setNotice(
        t(
          `Đã cập nhật tài khoản "${updatedUser.full_name}".`,
          `Updated account "${updatedUser.full_name}".`,
        ),
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleResetPassword = async (
    userId: string,
    payload: { newPassword: string; temporary: boolean },
  ) => {
    const target = resettingUser;
    try {
      setActionLoading(true);
      await resetUserPassword(userId, payload);
      setResettingUser(null);
      setNotice(
        t(
          `Đã đặt lại mật khẩu cho "${target?.full_name || "người dùng"}".`,
          `Reset password for "${target?.full_name || "user"}".`,
        ),
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingUser) return;
    const targetName = deletingUser.full_name;
    try {
      setActionLoading(true);
      setError(null);
      await deleteUser(deletingUser.id);
      setUsers((prev) => prev.filter((u) => u.id !== deletingUser.id));
      setTotal((prev) => Math.max(0, prev - 1));
      setDeletingUser(null);
      setNotice(
        t(
          `Đã xóa tài khoản "${targetName}" khỏi hệ thống.`,
          `Deleted account "${targetName}" from the system.`,
        ),
      );

      if (users.length === 1 && page > 1) {
        setPage(page - 1);
      }
    } catch (err) {
      setDeletingUser(null);
      setError(
        err instanceof Error
          ? err.message
          : t("Không thể xóa tài khoản", "Unable to delete account"),
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setActiveFilter("all");
    setPage(1);
  };

  return (
    <div className={styles.container}>
      {/* Page Title & Action Header */}
      <div className={styles.pageHeader}>
        <div>
          <p className={styles.pageEyebrow}>
            {t(
              "PHÂN CẤP ĐỊNH DANH: ADMIN > MANAGER > ĐIỀU HÀNH > NHÂN SỰ",
              "IDENTITY HIERARCHY: ADMIN > MANAGER > OPERATOR > STAFF",
            )}
          </p>
          <h1 className={styles.pageTitle}>
            {t("Quản lý người dùng & Phân quyền", "User Management & Role Permissions")}
          </h1>
          <p className={styles.pageSubtitle}>
            {t(
              "Cấp quyền theo phân bậc chặt chẽ: quyền cao nhất Admin quản trị toàn bộ (kể cả Manager), và không tài khoản nào được tự tắt trạng thái hoạt động của chính mình.",
              "Strict 4-tier RBAC: top-level Admin governs all accounts (including Managers), and no account can ever disable its own active status.",
            )}
          </p>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            onClick={() => void loadUsers()}
            disabled={loading}
            className={styles.refreshBtn}
            title={t("Làm mới dữ liệu từ Keycloak", "Sync from Keycloak")}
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
                ? t("Đang đồng bộ…", "Syncing…")
                : t("Làm mới", "Refresh")}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className={styles.primaryBtn}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span>{t("Tạo tài khoản", "Create Account")}</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <section
        className={styles.kpiGrid}
        aria-label={t("Thống kê nhanh tài khoản", "Account summary statistics")}
      >
        <article className={styles.kpiCard}>
          <div className={styles.kpiHeader}>
            <span>{t("Tổng tài khoản", "Total Accounts")}</span>
            <span className={`${styles.kpiIcon} ${styles.kpiIconTeal}`} aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </span>
          </div>
          <strong className={styles.kpiValue}>{total}</strong>
          <p className={styles.kpiMeta}>
            {t("Toàn bộ realm Keycloak", "Across Keycloak realm")}
          </p>
        </article>

        <article className={styles.kpiCard}>
          <div className={styles.kpiHeader}>
            <span>{t("Đang hoạt động", "Active")}</span>
            <span className={`${styles.kpiIcon} ${styles.kpiIconGreen}`} aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </span>
          </div>
          <strong className={styles.kpiValue}>{stats.activeCount}</strong>
          <p className={styles.kpiMeta}>
            {t(
              `Trên trang hiện tại (${users.length} dòng)`,
              `On current page (${users.length} rows)`,
            )}
          </p>
        </article>

        <article className={styles.kpiCard}>
          <div className={styles.kpiHeader}>
            <span>{t("Admin, Manager & Điều hành", "Privileged Roles")}</span>
            <span className={`${styles.kpiIcon} ${styles.kpiIconSky}`} aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </span>
          </div>
          <strong className={styles.kpiValue}>{stats.privilegedCount}</strong>
          <p className={styles.kpiMeta}>
            {t("Nhân sự có vai trò quản lý", "Management & operations accounts")}
          </p>
        </article>

        <article className={styles.kpiCard}>
          <div className={styles.kpiHeader}>
            <span>{t("Tạm khóa", "Locked")}</span>
            <span className={`${styles.kpiIcon} ${styles.kpiIconAmber}`} aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
              </svg>
            </span>
          </div>
          <strong className={styles.kpiValue}>{stats.inactiveCount}</strong>
          <p className={styles.kpiMeta}>
            {t("Tài khoản đang vô hiệu hóa", "Currently disabled accounts")}
          </p>
        </article>
      </section>

      {/* Alerts */}
      {notice && (
        <div className={styles.noticeBanner} role="status" aria-live="polite">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className={styles.bannerClose}
            aria-label={t("Đóng thông báo", "Dismiss notice")}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>
      )}

      {error && (
        <div className={styles.errorBanner} role="alert">
          <div>
            <strong>{t("Thông báo lỗi:", "Error:")}</strong> {error}
          </div>
          <button type="button" onClick={() => void loadUsers()} className={styles.retryBtn}>
            {t("Thử lại", "Retry")}
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className={styles.toolbarCard}>
        <div className={styles.searchBox}>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={styles.searchIcon}
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t(
              "Tìm theo họ tên, username hoặc địa chỉ email…",
              "Search by full name, username, or email address…",
            )}
            aria-label={t("Tìm kiếm người dùng", "Search users")}
            className={styles.searchInput}
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              className={styles.clearSearchBtn}
              aria-label={t("Xóa từ khóa tìm kiếm", "Clear search")}
              title={t("Xóa tìm kiếm", "Clear search")}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          )}
        </div>

        <div
          className={styles.filterChips}
          role="group"
          aria-label={t("Bộ lọc nhanh", "Quick filters")}
        >
          {filterChips.map((chip) => {
            const isSelected = activeFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setActiveFilter(chip.id)}
                className={isSelected ? styles.chipActive : styles.chip}
                aria-pressed={isSelected}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Data Table / Skeleton / Empty State */}
      {loading && users.length === 0 ? (
        <div
          className={styles.tableCard}
          role="status"
          aria-busy="true"
          aria-label={t("Đang tải danh sách người dùng", "Loading users")}
        >
          <div className={styles.skeletonList}>
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className={styles.skeletonRow}>
                <span className={styles.skeletonAvatar} />
                <span className={styles.skeletonLineWide} />
                <span className={styles.skeletonLineMed} />
                <span className={styles.skeletonPill} />
                <span className={styles.skeletonPill} />
              </div>
            ))}
          </div>
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className={styles.emptyState} role="status">
          <div className={styles.emptyIcon} aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </div>
          <h2>
            {t("Không tìm thấy người dùng phù hợp", "No matching users found")}
          </h2>
          <p>
            {debouncedSearch || activeFilter !== "all"
              ? t(
                  "Không có tài khoản nào khớp với từ khóa hoặc bộ lọc đang chọn.",
                  "No accounts match the current search keyword or filter.",
                )
              : t(
                  "Hiện chưa có tài khoản người dùng nào trong danh mục.",
                  "There are currently no user accounts in the directory.",
                )}
          </p>
          {(debouncedSearch || activeFilter !== "all") && (
            <button type="button" onClick={handleResetFilters} className={styles.resetFilterBtn}>
              {t("Xóa bộ lọc tìm kiếm", "Clear search filters")}
            </button>
          )}
        </div>
      ) : (
        <div className={styles.tableCard}>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">{t("Người dùng", "User")}</th>
                  <th scope="col">{t("Địa chỉ Email", "Email Address")}</th>
                  <th scope="col">{t("Vai trò", "Role")}</th>
                  <th scope="col">{t("Trạng thái", "Status")}</th>
                  <th scope="col">{t("Ngày tạo", "Created")}</th>
                  <th scope="col" className={styles.thActions}>
                    {t("Thao tác", "Actions")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => {
                  const roleMeta = getRoleMeta(user.keycloak_role);
                  const isSelf = Boolean(currentUserId && user.id === currentUserId);
                  const isTargetElevated =
                    user.keycloak_role === "tms-admin" ||
                    user.keycloak_role === "tms-manager";
                  const blockedByHierarchy =
                    !isCallerTopAdmin && !isSelf && isTargetElevated;
                  const canDelete = !isSelf && !blockedByHierarchy;

                  return (
                    <tr key={user.id} className={styles.row}>
                      <td>
                        <div className={styles.userCell}>
                          <span className={styles.userCellAvatar} aria-hidden="true">
                            {getInitials(user.full_name, user.email)}
                          </span>
                          <div className={styles.userCellInfo}>
                            <span className={styles.userFullName}>
                              {user.full_name}
                              {isSelf && (
                                <span
                                  style={{
                                    marginLeft: 6,
                                    padding: "1px 6px",
                                    borderRadius: 999,
                                    background: "var(--tms-primary-soft)",
                                    color: "var(--tms-primary-text)",
                                    border: "1px solid var(--tms-primary-border)",
                                    fontSize: "0.7rem",
                                    fontWeight: 700,
                                  }}
                                >
                                  {t("Bạn", "You")}
                                </span>
                              )}
                            </span>
                            {user.username && (
                              <span className={styles.userHandle}>@{user.username}</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className={styles.emailCell}>
                        {user.email ? (
                          <span className={styles.emailText}>{user.email}</span>
                        ) : (
                          <span className={styles.mutedDash}>
                            {t("Chưa cập nhật", "Not set")}
                          </span>
                        )}
                      </td>
                      <td>
                        <span className={`${styles.badge} ${roleMeta.className}`}>
                          {roleMeta.label}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`${styles.statusBadge} ${
                            user.is_active ? styles.statusActive : styles.statusInactive
                          }`}
                        >
                          <span className={styles.statusDot} aria-hidden="true" />
                          {user.is_active
                            ? t("Đang hoạt động", "Active")
                            : t("Tạm khóa", "Locked")}
                        </span>
                      </td>
                      <td className={styles.dateCell}>
                        {new Date(user.created_at).toLocaleDateString(dateLocale, {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                        })}
                      </td>
                      <td className={styles.actionsCell}>
                        <div className={styles.rowActions}>
                          <button
                            type="button"
                            className={styles.actionBtn}
                            onClick={() => setEditingUser(user)}
                            disabled={actionLoading || blockedByHierarchy}
                            title={
                              blockedByHierarchy
                                ? t(
                                    "Chỉ Admin cấp cao nhất mới có quyền chỉnh sửa tài khoản Admin / Manager khác",
                                    "Only top-level Admin can edit other Admin / Manager accounts",
                                  )
                                : t(
                                    `Sửa & Phân quyền ${user.full_name}`,
                                    `Edit & Assign Role for ${user.full_name}`,
                                  )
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
                              aria-hidden="true"
                            >
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                            </svg>
                            <span className={styles.actionLabel}>
                              {isSelf
                                ? t("Hồ sơ", "Profile")
                                : t("Sửa / Quyền", "Edit / Role")}
                            </span>
                          </button>

                          <button
                            type="button"
                            className={styles.actionBtn}
                            onClick={() => setResettingUser(user)}
                            disabled={actionLoading || blockedByHierarchy}
                            title={
                              blockedByHierarchy
                                ? t(
                                    "Chỉ Admin cấp cao nhất mới được đặt lại mật khẩu cho Admin / Manager khác",
                                    "Only top-level Admin can reset passwords for other Admin / Manager accounts",
                                  )
                                : t(
                                    `Đặt lại mật khẩu cho ${user.full_name}`,
                                    `Reset password for ${user.full_name}`,
                                  )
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
                              aria-hidden="true"
                            >
                              <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
                            </svg>
                            <span className={styles.actionLabel}>
                              {t("Mật khẩu", "Password")}
                            </span>
                          </button>

                          <button
                            type="button"
                            className={`${styles.actionBtn} ${styles.deleteBtn}`}
                            onClick={() => canDelete && setDeletingUser(user)}
                            disabled={actionLoading || !canDelete}
                            title={
                              isSelf
                                ? t(
                                    "Không thể tự xóa tài khoản đang đăng nhập",
                                    "Cannot delete your own active account",
                                  )
                                : blockedByHierarchy
                                  ? t(
                                      "Chỉ Admin cấp cao nhất mới có quyền xóa tài khoản Admin / Manager",
                                      "Only top-level Admin can delete Admin / Manager accounts",
                                    )
                                  : t(`Xóa ${user.full_name}`, `Delete ${user.full_name}`)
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
                              aria-hidden="true"
                            >
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Bar */}
          <div className={styles.paginationBar}>
            <div className={styles.paginationSummary}>
              {t("Hiển thị", "Showing")} <strong>{filteredUsers.length}</strong> /{" "}
              <strong>{total}</strong> {t("tài khoản", "accounts")}
            </div>

            <div className={styles.paginationControls}>
              <label className={styles.limitLabel}>
                <span>{t("Hiển thị", "Rows")}</span>
                <select
                  value={limit}
                  onChange={(e) => {
                    setLimit(Number(e.target.value));
                    setPage(1);
                  }}
                  className={styles.limitSelect}
                  aria-label={t("Số dòng mỗi trang", "Rows per page")}
                >
                  <option value={10}>10 {t("dòng", "rows")}</option>
                  <option value={20}>20 {t("dòng", "rows")}</option>
                  <option value={50}>50 {t("dòng", "rows")}</option>
                  <option value={100}>100 {t("dòng", "rows")}</option>
                </select>
              </label>

              <div className={styles.pageNavGroup}>
                <button
                  type="button"
                  onClick={() => page > 1 && setPage(page - 1)}
                  disabled={page <= 1 || loading}
                  className={styles.paginationBtn}
                >
                  {t("← Trước", "← Prev")}
                </button>
                <span className={styles.pageIndicator}>
                  {t("Trang", "Page")} <strong>{page}</strong> /{" "}
                  <strong>{totalPages}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => page < totalPages && setPage(page + 1)}
                  disabled={page >= totalPages || loading}
                  className={styles.paginationBtn}
                >
                  {t("Tiếp →", "Next →")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <UserCreateModal
        isOpen={showCreateModal}
        currentUserRole={currentUserRole}
        onClose={() => setShowCreateModal(false)}
        onCreate={handleCreateUser}
      />

      <UserEditModal
        user={editingUser}
        isOpen={!!editingUser}
        currentUserId={currentUserId}
        currentUserRole={currentUserRole}
        onClose={() => setEditingUser(null)}
        onSave={handleSaveUser}
      />

      <PasswordResetModal
        user={resettingUser}
        isOpen={!!resettingUser}
        onClose={() => setResettingUser(null)}
        onReset={handleResetPassword}
      />

      <DeleteConfirmDialog
        isOpen={!!deletingUser}
        userName={deletingUser?.full_name || t("Người dùng", "User")}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingUser(null)}
      />
    </div>
  );
}
