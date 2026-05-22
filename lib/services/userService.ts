/**
 * User Service Client
 * Fetches user data from Keycloak via backend API
 */

export interface User {
  id: string;
  keycloak_id: string;
  email: string;
  full_name: string;
  keycloak_role: 'tms-admin' | 'tms-user' | 'tms-operator';
  avatar_url?: string;
  bio?: string;
  phone?: string;
  is_active: boolean;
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
 * Fetch list of users with pagination from Keycloak
 */
export async function fetchUsers(page: number = 1, limit: number = 20): Promise<UserListResponse> {
  const response = await fetch(
    `/api/users?page=${page}&limit=${limit}`,
    {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    }
  );

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || error.error || `Failed to fetch users (${response.status})`);
  }

  return response.json();
}

/**
 * Fetch single user by ID
 */
export async function fetchUserById(userId: string): Promise<User> {
  const response = await fetch(
    `/api/users?id=${userId}`,
    {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    }
  );

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || error.error || `Failed to fetch user (${response.status})`);
  }

  const data = await response.json();
  return data.data[0] || data;
}

/**
 * Search users by email or name
 */
export async function searchUsers(query: string, page: number = 1, limit: number = 20): Promise<UserListResponse> {
  const response = await fetch(
    `/api/users?search=${encodeURIComponent(query)}&page=${page}&limit=${limit}`,
    {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    }
  );

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || error.error || `Failed to search users (${response.status})`);
  }

  return response.json();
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
  const response = await fetch('/api/users', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      userId,
      ...updates,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || error.error || `Failed to update user (${response.status})`);
  }

  const result = await response.json();
  return result.data;
}

/**
 * Delete user
 */
export async function deleteUser(userId: string): Promise<void> {
  const response = await fetch(`/api/users?id=${userId}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || error.error || `Failed to delete user (${response.status})`);
  }
}
