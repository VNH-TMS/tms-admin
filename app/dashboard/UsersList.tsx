"use client";

import { useEffect, useState } from "react";
import {
  fetchUsers,
  User,
  UserListResponse,
  updateUser,
  deleteUser,
} from "@/lib/services/userService";
import UserEditModal from "./UserEditModal";
import DeleteConfirmDialog from "./DeleteConfirmDialog";
import styles from "./UsersList.module.css";

export default function UsersList() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [limit, setLimit] = useState(20);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [deletingUser, setDeletingUser] = useState<User | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const loadUsers = async () => {
      try {
        setLoading(true);
        setError(null);
        const response: UserListResponse = await fetchUsers(page, limit);
        setUsers(response.data);
        setTotal(response.total);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load users");
        setUsers([]);
      } finally {
        setLoading(false);
      }
    };

    loadUsers();
  }, [page, limit]);

  const totalPages = Math.ceil(total / limit);

  const handlePreviousPage = () => {
    if (page > 1) setPage(page - 1);
  };

  const handleNextPage = () => {
    if (page < totalPages) setPage(page + 1);
  };

  const handleEditUser = (user: User) => {
    setEditingUser(user);
  };

  const handleSaveUser = async (userId: string, data: any) => {
    try {
      setActionLoading(true);
      const updatedUser = await updateUser(userId, data);
      setUsers((prev) => prev.map((u) => (u.id === userId ? updatedUser : u)));
      setEditingUser(null);
    } catch (err) {
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteUser = (user: User) => {
    setDeletingUser(user);
  };

  const handleConfirmDelete = async () => {
    if (!deletingUser) return;

    try {
      setActionLoading(true);
      await deleteUser(deletingUser.id);
      setUsers((prev) => prev.filter((u) => u.id !== deletingUser.id));
      setDeletingUser(null);

      // Update total count
      if (users.length === 1 && page > 1) {
        setPage(page - 1);
      }
    } catch (err) {
      throw err;
    } finally {
      setActionLoading(false);
    }
  };

  const getRoleColor = (role: string): string => {
    switch (role) {
      case "tms-admin":
        return styles.roleAdmin;
      case "tms-operator":
        return styles.roleOperator;
      default:
        return styles.roleUser;
    }
  };

  const getStatusColor = (isActive: boolean): string => {
    return isActive ? styles.statusActive : styles.statusInactive;
  };

  if (loading && users.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>
          <div className={styles.spinner}></div>
          <p>Loading users...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {error && (
        <div className={styles.error} role="alert">
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className={styles.header}>
        <h1>Users Management</h1>
        <div className={styles.stats}>
          <span className={styles.statItem}>
            Total Users: <strong>{total}</strong>
          </span>
          <span className={styles.statItem}>
            Page:{" "}
            <strong>
              {page} of {totalPages}
            </strong>
          </span>
        </div>
      </div>

      {users.length === 0 ? (
        <div className={styles.emptyState}>
          <p>No users found</p>
        </div>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Email</th>
                <th>Full Name</th>
                <th>Role</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className={styles.row}>
                  <td className={styles.email}>{user.email}</td>
                  <td className={styles.name}>{user.full_name}</td>
                  <td>
                    <span className={`${styles.badge} ${getRoleColor(user.keycloak_role)}`}>
                      {user.keycloak_role.replace("tms-", "")}
                    </span>
                  </td>
                  <td>
                    <span className={`${styles.badge} ${getStatusColor(user.is_active)}`}>
                      {user.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className={styles.date}>
                    {new Date(user.created_at).toLocaleString("vi-VN")}
                  </td>
                  <td>
                    <button
                      className={styles.actionBtn}
                      onClick={() => handleEditUser(user)}
                      disabled={actionLoading}
                      title="Edit user"
                      aria-label="Edit user"
                    >
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                      </svg>
                    </button>
                    <button
                      className={`${styles.actionBtn} ${styles.deleteBtn}`}
                      onClick={() => handleDeleteUser(user)}
                      disabled={actionLoading}
                      title="Delete user"
                      aria-label="Delete user"
                    >
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        <line x1="10" y1="11" x2="10" y2="17"></line>
                        <line x1="14" y1="11" x2="14" y2="17"></line>
                      </svg>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className={styles.pagination}>
        <button onClick={handlePreviousPage} disabled={page === 1} className={styles.paginationBtn}>
          ← Previous
        </button>

        <div className={styles.pageInfo}>
          <span>
            Page <strong>{page}</strong> of <strong>{totalPages}</strong>
          </span>
        </div>

        <button
          onClick={handleNextPage}
          disabled={page >= totalPages}
          className={styles.paginationBtn}
        >
          Next →
        </button>

        <select
          value={limit}
          onChange={(e) => {
            setLimit(Number(e.target.value));
            setPage(1);
          }}
          className={styles.limitSelect}
        >
          <option value={10}>10 per page</option>
          <option value={20}>20 per page</option>
          <option value={50}>50 per page</option>
          <option value={100}>100 per page</option>
        </select>
      </div>

      <UserEditModal
        user={editingUser}
        isOpen={!!editingUser}
        onClose={() => setEditingUser(null)}
        onSave={handleSaveUser}
      />

      <DeleteConfirmDialog
        isOpen={!!deletingUser}
        userName={deletingUser?.full_name || "User"}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingUser(null)}
      />
    </div>
  );
}
