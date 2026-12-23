/**
 * User Service Client
 * Fetches user data from Keycloak via backend API
 */

export interface User {
  id: string;
  keycloak_id: string;
  username?: string;
  first_name?: string;
  last_name?: string;
  email: string;
  full_name: string;
  keycloak_role: "tms-admin" | "tms-user" | "tms-operator";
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

/**
 * Fetch list of users with pagination and optional search query from Keycloak
 */
export async function fetchUsers(
  page: number = 1,
  limit: number = 20,
  search?: string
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
    headers: {
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || error.error || `Không thể tải danh sách người dùng (${response.status})`);
  }

  return response.json();
}

/**
 * Fetch single user by ID
 */
export async function fetchUserById(userId: string): Promise<User> {
  const response = await fetch(`/api/users?id=${encodeURIComponent(userId)}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || error.error || `Không thể tải thông tin người dùng (${response.status})`);
  }

  const data = await response.json();
  return data.data?.[0] || data;
}

/**
 * Search users by email or name
 */
export async function searchUsers(
  query: string,
  page: number = 1,
  limit: number = 20
): Promise<UserListResponse> {
  return fetchUsers(page, limit, query);
}

/**
 * Update user information
 */
export async function updateUser(
  userId: string,
  updates: {
    firstName?: string;
    lastName?: string;
    email?: string;
    enabled?: boolean;
  }
): Promise<User> {
  const response = await fetch("/api/users", {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      userId,
      ...updates,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || error.error || `Không thể cập nhật người dùng (${response.status})`);
  }

  const result = await response.json();
  return result.data;
}

/**
 * Delete user
 */
export async function deleteUser(userId: string): Promise<void> {
  const response = await fetch(`/api/users?id=${encodeURIComponent(userId)}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || error.error || `Không thể xóa người dùng (${response.status})`);
  }
}
