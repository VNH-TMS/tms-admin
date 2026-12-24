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

const FILTER_CHIPS: Array<{ id: FilterChip; label: string }> = [
  { id: "all", label: "Tất cả" },
  { id: "active", label: "Đang hoạt động" },
  { id: "inactive", label: "Tạm khóa" },
  { id: "admin", label: "Admin" },
  { id: "manager", label: "Manager" },
  { id: "operator", label: "Điều hành" },
  { id: "user", label: "Nhân sự" },
];

function getRoleMeta(role: string): { label: string; className: string } {
  switch (role) {
    case "tms-admin":
      return { label: "Admin", className: styles.roleAdmin };
    case "tms-manager":
      return { label: "Manager", className: styles.roleManager };
    case "tms-operator":
      return { label: "Điều hành", className: styles.roleOperator };
    default:
      return { label: "Nhân sự", className: styles.roleUser };
  }
}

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
          : "Không thể tải danh sách người dùng",
      );
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch]);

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
        `Đã khởi tạo tài khoản "@${created.username || payload.username}" thành công.`,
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
      setNotice(`Đã cập nhật tài khoản "${updatedUser.full_name}".`);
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
        `Đã đặt lại mật khẩu cho "${target?.full_name || "người dùng"}".`,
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
      setNotice(`Đã xóa tài khoản "${targetName}" khỏi hệ thống.`);

      if (users.length === 1 && page > 1) {
        setPage(page - 1);
      }
    } catch (err) {
      setDeletingUser(null);
      setError(
        err instanceof Error ? err.message : "Không thể xóa tài khoản",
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
            PHÂN CẤP ĐỊNH DANH: ADMIN &gt; MANAGER &gt; ĐIỀU HÀNH &gt; NHÂN SỰ
          </p>
          <h1 className={styles.pageTitle}>Quản lý người dùng &amp; Phân quyền</h1>
          <p className={styles.pageSubtitle}>
            Cấp quyền theo phân bậc chặt chẽ: quyền cao nhất <strong>Admin</strong> quản trị toàn bộ
            (kể cả <strong>Manager</strong>), và không tài khoản nào được tự tắt trạng thái hoạt động
            của chính mình.
          </p>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            onClick={() => void loadUsers()}
            disabled={loading}
            className={styles.refreshBtn}
            title="Làm mới dữ liệu từ Keycloak"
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
            <span>{loading ? "Đang đồng bộ…" : "Làm mới"}</span>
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
            <span>Tạo tài khoản</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <section className={styles.kpiGrid} aria-label="Thống kê nhanh tài khoản">
        <article className={styles.kpiCard}>
          <div className={styles.kpiHeader}>
            <span>Tổng tài khoản</span>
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
          <p className={styles.kpiMeta}>Toàn bộ realm Keycloak</p>
        </article>

        <article className={styles.kpiCard}>
          <div className={styles.kpiHeader}>
            <span>Đang hoạt động</span>
            <span className={`${styles.kpiIcon} ${styles.kpiIconGreen}`} aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </span>
          </div>
          <strong className={styles.kpiValue}>{stats.activeCount}</strong>
          <p className={styles.kpiMeta}>Trên trang hiện tại ({users.length} dòng)</p>
        </article>

        <article className={styles.kpiCard}>
          <div className={styles.kpiHeader}>
            <span>Admin, Manager &amp; Điều hành</span>
            <span className={`${styles.kpiIcon} ${styles.kpiIconSky}`} aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </span>
          </div>
          <strong className={styles.kpiValue}>{stats.privilegedCount}</strong>
          <p className={styles.kpiMeta}>Nhân sự có vai trò quản lý</p>
        </article>

        <article className={styles.kpiCard}>
          <div className={styles.kpiHeader}>
            <span>Tạm khóa</span>
            <span className={`${styles.kpiIcon} ${styles.kpiIconAmber}`} aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
              </svg>
            </span>
          </div>
          <strong className={styles.kpiValue}>{stats.inactiveCount}</strong>
          <p className={styles.kpiMeta}>Tài khoản đang vô hiệu hóa</p>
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
            aria-label="Đóng thông báo"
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
            <strong>Thông báo lỗi:</strong> {error}
          </div>
          <button type="button" onClick={() => void loadUsers()} className={styles.retryBtn}>
            Thử lại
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
            placeholder="Tìm theo họ tên, username hoặc địa chỉ email…"
            aria-label="Tìm kiếm người dùng"
            className={styles.searchInput}
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              className={styles.clearSearchBtn}
              aria-label="Xóa từ khóa tìm kiếm"
              title="Xóa tìm kiếm"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          )}
        </div>

        <div className={styles.filterChips} role="group" aria-label="Bộ lọc nhanh">
          {FILTER_CHIPS.map((chip) => {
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
          aria-label="Đang tải danh sách người dùng"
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
          <h2>Không tìm thấy người dùng phù hợp</h2>
          <p>
            {debouncedSearch || activeFilter !== "all"
              ? "Không có tài khoản nào khớp với từ khóa hoặc bộ lọc đang chọn."
              : "Hiện chưa có tài khoản người dùng nào trong danh mục."}
          </p>
          {(debouncedSearch || activeFilter !== "all") && (
            <button type="button" onClick={handleResetFilters} className={styles.resetFilterBtn}>
              Xóa bộ lọc tìm kiếm
            </button>
          )}
        </div>
      ) : (
        <div className={styles.tableCard}>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Người dùng</th>
                  <th scope="col">Địa chỉ Email</th>
                  <th scope="col">Vai trò</th>
                  <th scope="col">Trạng thái</th>
                  <th scope="col">Ngày tạo</th>
                  <th scope="col" className={styles.thActions}>
                    Thao tác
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
                  // Manager cannot edit/reset/delete other Admin or Manager accounts (can still edit own profile)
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
                                    background: "#F0FDFA",
                                    color: "#0F766E",
                                    border: "1px solid #99F6E4",
                                    fontSize: "0.7rem",
                                    fontWeight: 700,
                                  }}
                                >
                                  Bạn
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
                          <span className={styles.mutedDash}>Chưa cập nhật</span>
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
                          {user.is_active ? "Đang hoạt động" : "Tạm khóa"}
                        </span>
                      </td>
                      <td className={styles.dateCell}>
                        {new Date(user.created_at).toLocaleDateString("vi-VN", {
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
                                ? "Chỉ Admin cấp cao nhất mới có quyền chỉnh sửa tài khoản Admin / Manager khác"
                                : `Sửa & Phân quyền ${user.full_name}`
                            }
                            aria-label={`Sửa và phân quyền tài khoản ${user.full_name}`}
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
                              {isSelf ? "Hồ sơ" : "Sửa / Quyền"}
                            </span>
                          </button>

                          <button
                            type="button"
                            className={styles.actionBtn}
                            onClick={() => setResettingUser(user)}
                            disabled={actionLoading || blockedByHierarchy}
                            title={
                              blockedByHierarchy
                                ? "Chỉ Admin cấp cao nhất mới được đặt lại mật khẩu cho Admin / Manager khác"
                                : `Đặt lại mật khẩu cho ${user.full_name}`
                            }
                            aria-label={`Đặt lại mật khẩu cho ${user.full_name}`}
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
                            <span className={styles.actionLabel}>Mật khẩu</span>
                          </button>

                          <button
                            type="button"
                            className={`${styles.actionBtn} ${styles.deleteBtn}`}
                            onClick={() => canDelete && setDeletingUser(user)}
                            disabled={actionLoading || !canDelete}
                            title={
                              isSelf
                                ? "Không thể tự xóa tài khoản đang đăng nhập"
                                : blockedByHierarchy
                                  ? "Chỉ Admin cấp cao nhất mới có quyền xóa tài khoản Admin / Manager"
                                  : `Xóa ${user.full_name}`
                            }
                            aria-label={`Xóa tài khoản ${user.full_name}`}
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
              Hiển thị <strong>{filteredUsers.length}</strong> / <strong>{total}</strong> tài khoản
            </div>

            <div className={styles.paginationControls}>
              <label className={styles.limitLabel}>
                <span>Hiển thị</span>
                <select
                  value={limit}
                  onChange={(e) => {
                    setLimit(Number(e.target.value));
                    setPage(1);
                  }}
                  className={styles.limitSelect}
                  aria-label="Số dòng mỗi trang"
                >
                  <option value={10}>10 dòng</option>
                  <option value={20}>20 dòng</option>
                  <option value={50}>50 dòng</option>
                  <option value={100}>100 dòng</option>
                </select>
              </label>

              <div className={styles.pageNavGroup}>
                <button
                  type="button"
                  onClick={() => page > 1 && setPage(page - 1)}
                  disabled={page <= 1 || loading}
                  className={styles.paginationBtn}
                  aria-label="Trang trước"
                >
                  ← Trước
                </button>
                <span className={styles.pageIndicator}>
                  Trang <strong>{page}</strong> / <strong>{totalPages}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => page < totalPages && setPage(page + 1)}
                  disabled={page >= totalPages || loading}
                  className={styles.paginationBtn}
                  aria-label="Trang tiếp theo"
                >
                  Tiếp →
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
        userName={deletingUser?.full_name || "Người dùng"}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingUser(null)}
      />
    </div>
  );
}
