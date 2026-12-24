/**
 * User Service Client
 * Manages Keycloak users, roles, and password resets via tms-admin BFF API
 */

export type UserRole =
  | "tms-admin"
  | "tms-manager"
  | "tms-operator"
  | "tms-user";

export interface User {
  id: string;
  keycloak_id: string;
  username?: string;
  first_name?: string;
  last_name?: string;
  email: string;
  full_name: string;
  keycloak_role: UserRole;
  avatar_url?: string;
  bio?: string;
  phone?: string;
  is_active: boolean;
  email_verified?: boolean;
  created_at: string;
  updated_at: string;
  last_login_at?: string;
}

export interface UserListResponse {
  data: User[];
  total: number;
  page: number;
  limit: number;
}

export async function fetchUsers(
  page: number = 1,
  limit: number = 20,
  search?: string,
): Promise<UserListResponse> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  if (search && search.trim()) {
    params.set("search", search.trim());
  }

  const response = await fetch(`/api/users?${params.toString()}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(
      error.message ||
        error.error ||
        `Không thể tải danh sách người dùng (${response.status})`,
    );
  }

  return response.json();
}

export async function createUser(payload: {
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  password: string;
  temporaryPassword?: boolean;
  role: UserRole;
  enabled?: boolean;
}): Promise<User> {
  const response = await fetch("/api/users", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      result.error ||
        result.message ||
        `Không thể tạo tài khoản mới (${response.status})`,
    );
  }

  return result.data;
}

export async function updateUser(
  userId: string,
  updates: {
    firstName?: string;
    lastName?: string;
    email?: string;
    enabled?: boolean;
    role?: UserRole;
  },
): Promise<User> {
  const response = await fetch("/api/users", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userId,
      ...updates,
    }),
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      result.error ||
        result.message ||
        `Không thể cập nhật người dùng (${response.status})`,
    );
  }

  return result.data;
}

export async function resetUserPassword(
  userId: string,
  payload: { newPassword: string; temporary?: boolean },
): Promise<void> {
  const response = await fetch(
    `/api/users/${encodeURIComponent(userId)}/reset-password`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  );

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      result.error ||
        result.message ||
        `Không thể đặt lại mật khẩu (${response.status})`,
    );
  }
}

export async function deleteUser(userId: string): Promise<void> {
  const response = await fetch(
    `/api/users?id=${encodeURIComponent(userId)}`,
    {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
    },
  );

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(
      error.error ||
        error.message ||
        `Không thể xóa người dùng (${response.status})`,
    );
  }
}
