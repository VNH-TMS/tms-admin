/**
 * Keycloak Admin API Service
 * Backend endpoint to fetch users from Keycloak
 */


import { NextRequest, NextResponse } from "next/server";
import { getSessionCookiePrefix, verifyAndCheckAdminRole } from "../../../lib/keycloak";

const KEYCLOAK_URL = process.env.NEXT_PUBLIC_KEYCLOAK_URL || "https://auth.clound.io.vn/auth";
const KEYCLOAK_REALM = process.env.NEXT_PUBLIC_KEYCLOAK_REALM || "tms";
const KEYCLOAK_ADMIN_CLIENT_ID = process.env.KEYCLOAK_ADMIN_CLIENT_ID || process.env.NEXT_PUBLIC_KEYCLOAK_CLIENT_ID || "tms-admin";
const KEYCLOAK_ADMIN_CLIENT_SECRET = process.env.KEYCLOAK_ADMIN_CLIENT_SECRET || process.env.KEYCLOAK_CLIENT_SECRET || "";

interface KeycloakUser {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  enabled: boolean;
  emailVerified: boolean;
  createdTimestamp: number;
  attributes?: {
    [key: string]: string[];
  };
  realmRoles?: string[];
}

async function requireAdmin(request: NextRequest): Promise<NextResponse | null> {
  const cookiePrefix = getSessionCookiePrefix();
  const accessToken = request.cookies.get(`${cookiePrefix}access_token`)?.value;

  if (!accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isValidAdmin = await verifyAndCheckAdminRole(accessToken);
  if (!isValidAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return null;
}

/**
 * Get admin access token from Keycloak via service-account client_credentials (AUTH-06)
 */
async function getAdminAccessToken(): Promise<string> {
  if (!KEYCLOAK_ADMIN_CLIENT_SECRET) {
    throw new Error("KEYCLOAK_ADMIN_CLIENT_SECRET is required for Keycloak Admin API access");
  }

  const tokenEndpoint = `${KEYCLOAK_URL}/realms/${KEYCLOAK_REALM}/protocol/openid-connect/token`;
  const params = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: KEYCLOAK_ADMIN_CLIENT_ID,
    client_secret: KEYCLOAK_ADMIN_CLIENT_SECRET,
  });

  const response = await fetch(tokenEndpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(
      `Keycloak token error (${response.status}): ${errBody.error || response.statusText}`
    );
  }

  const data = await response.json();
  return data.access_token;
}

async function fetchRoleUserIds(adminToken: string, roleName: string): Promise<Set<string>> {
  try {
    const endpoint = `${KEYCLOAK_URL}/admin/realms/${KEYCLOAK_REALM}/roles/${encodeURIComponent(roleName)}/users?max=500`;
    const res = await fetch(endpoint, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": "application/json",
      },
    });
    if (!res.ok) return new Set();
    const list = (await res.json()) as Array<{ id?: string }>;
    return new Set(list.map((u) => u.id).filter((id): id is string => Boolean(id)));
  } catch {
    return new Set();
  }
}

/**
 * Fetch users from Keycloak Admin API
 */
async function getKeycloakUsers(
  page: number = 1,
  limit: number = 20,
  search?: string
): Promise<{
  users: KeycloakUser[];
  total: number;
  adminIds: Set<string>;
  operatorIds: Set<string>;
}> {
  const adminToken = await getAdminAccessToken();
  const first = (page - 1) * limit; // Keycloak uses "first" for offset

  let usersEndpoint = `${KEYCLOAK_URL}/admin/realms/${KEYCLOAK_REALM}/users?first=${first}&max=${limit}`;

  // Add search parameter if provided
  if (search) {
    usersEndpoint += `&search=${encodeURIComponent(search)}`;
  }

  let countEndpoint = `${KEYCLOAK_URL}/admin/realms/${KEYCLOAK_REALM}/users/count`;
  if (search) {
    countEndpoint += `?search=${encodeURIComponent(search)}`;
  }

  const [response, countResponse, adminIds, operatorIds] = await Promise.all([
    fetch(usersEndpoint, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": "application/json",
      },
    }),
    fetch(countEndpoint, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": "application/json",
      },
    }),
    fetchRoleUserIds(adminToken, "tms-admin"),
    fetchRoleUserIds(adminToken, "tms-operator"),
  ]);

  if (!response.ok) {
    throw new Error(`Failed to fetch users: ${response.statusText}`);
  }

  const total = countResponse.ok ? await countResponse.json() : 0;
  const users = await response.json();

  return { users, total, adminIds, operatorIds };
}

/**
 * Convert Keycloak user to our format
 */
function transformKeycloakUser(
  kcUser: KeycloakUser,
  adminIds?: Set<string>,
  operatorIds?: Set<string>
) {
  const isAdmin = adminIds?.has(kcUser.id) || kcUser.realmRoles?.includes("tms-admin");
  const isOperator = operatorIds?.has(kcUser.id) || kcUser.realmRoles?.includes("tms-operator");

  return {
    id: kcUser.id,
    keycloak_id: kcUser.id,
    username: kcUser.username || "",
    first_name: kcUser.firstName || "",
    last_name: kcUser.lastName || "",
    email: kcUser.email || "",
    full_name: `${kcUser.firstName || ""} ${kcUser.lastName || ""}`.trim() || kcUser.username,
    keycloak_role: isAdmin ? "tms-admin" : isOperator ? "tms-operator" : "tms-user",
    avatar_url: undefined,
    bio: undefined,
    phone: undefined,
    is_active: kcUser.enabled,
    email_verified: Boolean(kcUser.emailVerified),
    created_at: new Date(kcUser.createdTimestamp || Date.now()).toISOString(),
    updated_at: new Date(kcUser.createdTimestamp || Date.now()).toISOString(),
    last_login_at: undefined,
  };
}

export async function GET(request: NextRequest) {
  const guard = await requireAdmin(request);
  if (guard) return guard;

  try {
    const searchParams = request.nextUrl.searchParams;
    const page = Number(searchParams.get("page")) || 1;
    const limit = Number(searchParams.get("limit")) || 20;
    const search = searchParams.get("search") || undefined;

    const { users, total, adminIds, operatorIds } = await getKeycloakUsers(page, limit, search);

    return NextResponse.json({
      data: users.map((u) => transformKeycloakUser(u, adminIds, operatorIds)),
      total,
      page,
      limit,
    });
  } catch (error) {
    console.error("Error fetching users from Keycloak:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch users" },
      { status: 500 }
    );
  }
}

/**
 * Update user information
 */
export async function PUT(request: NextRequest) {
  const guard = await requireAdmin(request);
  if (guard) return guard;

  try {
    const body = await request.json();
    const { userId, firstName, lastName, email, enabled } = body;

    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    const adminToken = await getAdminAccessToken();

    const updateEndpoint = `${KEYCLOAK_URL}/admin/realms/${KEYCLOAK_REALM}/users/${userId}`;

    const updateData: any = {};
    if (firstName !== undefined) updateData.firstName = firstName;
    if (lastName !== undefined) updateData.lastName = lastName;
    if (email !== undefined) updateData.email = email;
    if (enabled !== undefined) updateData.enabled = enabled;

    const response = await fetch(updateEndpoint, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updateData),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to update user: ${response.statusText} - ${errorText}`);
    }

    // Fetch updated user
    const userResponse = await fetch(updateEndpoint, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": "application/json",
      },
    });

    if (!userResponse.ok) {
      throw new Error("Failed to fetch updated user");
    }

    const [updatedUser, adminIds, operatorIds] = await Promise.all([
      userResponse.json(),
      fetchRoleUserIds(adminToken, "tms-admin"),
      fetchRoleUserIds(adminToken, "tms-operator"),
    ]);

    return NextResponse.json({
      success: true,
      data: transformKeycloakUser(updatedUser, adminIds, operatorIds),
    });
  } catch (error) {
    console.error("Error updating user:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update user" },
      { status: 500 }
    );
  }
}

/**
 * Delete user
 */
export async function DELETE(request: NextRequest) {
  const guard = await requireAdmin(request);
  if (guard) return guard;

  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get("id");

    if (!userId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 });
    }

    const adminToken = await getAdminAccessToken();

    const deleteEndpoint = `${KEYCLOAK_URL}/admin/realms/${KEYCLOAK_REALM}/users/${userId}`;

    const response = await fetch(deleteEndpoint, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok && response.status !== 204) {
      const errorText = await response.text();
      throw new Error(`Failed to delete user: ${response.statusText} - ${errorText}`);
    }

    return NextResponse.json({
      success: true,
      message: "User deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting user:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete user" },
      { status: 500 }
    );
  }
}
