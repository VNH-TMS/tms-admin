import { NextRequest, NextResponse } from "next/server";
import { getVerifiedAdminUser } from "@/lib/api-utils";
import {
  getKeycloakServiceToken,
  KEYCLOAK_REALM,
  KEYCLOAK_URL,
  recordAdminAudit,
} from "@/lib/admin-backend";

export type AdminUserRole =
  | "tms-admin"
  | "tms-manager"
  | "tms-operator"
  | "tms-user";

interface KeycloakUser {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  enabled: boolean;
  emailVerified: boolean;
  createdTimestamp: number;
  realmRoles?: string[];
}

interface KeycloakRoleRep {
  id: string;
  name: string;
  description?: string;
}

const ROLE_RANK: Record<AdminUserRole, number> = {
  "tms-admin": 4,
  "tms-manager": 3,
  "tms-operator": 2,
  "tms-user": 1,
};

function getRoleVietnameseLabel(role: AdminUserRole | string): string {
  switch (role) {
    case "tms-admin":
      return "Admin";
    case "tms-manager":
      return "Manager";
    case "tms-operator":
      return "Điều hành";
    default:
      return "Nhân sự";
  }
}

async function fetchRoleUserIds(
  adminToken: string,
  roleName: string,
): Promise<Set<string>> {
  try {
    const endpoint = `${KEYCLOAK_URL}/admin/realms/${KEYCLOAK_REALM}/roles/${encodeURIComponent(roleName)}/users?max=500`;
    const res = await fetch(endpoint, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });
    if (!res.ok) return new Set();
    const list = (await res.json()) as Array<{ id?: string }>;
    return new Set(
      list.map((u) => u.id).filter((id): id is string => Boolean(id)),
    );
  } catch {
    return new Set();
  }
}

async function fetchAllPrivilegeSets(adminToken: string): Promise<{
  adminIds: Set<string>;
  managerIds: Set<string>;
  operatorIds: Set<string>;
}> {
  const [adminA, adminB, adminC, managerA, managerB, operatorIds] =
    await Promise.all([
      fetchRoleUserIds(adminToken, "admin"),
      fetchRoleUserIds(adminToken, "tms-admin"),
      fetchRoleUserIds(adminToken, "tms admin"),
      fetchRoleUserIds(adminToken, "tms-manager"),
      fetchRoleUserIds(adminToken, "manager"),
      fetchRoleUserIds(adminToken, "tms-operator"),
    ]);
  const adminIds = new Set<string>([
    ...Array.from(adminA),
    ...Array.from(adminB),
    ...Array.from(adminC),
  ]);
  const managerIds = new Set<string>([
    ...Array.from(managerA),
    ...Array.from(managerB),
  ]);
  return { adminIds, managerIds, operatorIds };
}

async function getTargetEffectiveRole(
  adminToken: string,
  userId: string,
): Promise<AdminUserRole> {
  const res = await fetch(
    `${KEYCLOAK_URL}/admin/realms/${KEYCLOAK_REALM}/users/${userId}/role-mappings/realm`,
    {
      headers: { Authorization: `Bearer ${adminToken}` },
      cache: "no-store",
    },
  );
  if (!res.ok) return "tms-user";
  const roles = (await res.json()) as KeycloakRoleRep[];
  const names = new Set(roles.map((r) => r.name));
  if (names.has("tms-admin") || names.has("tms admin") || names.has("admin")) {
    return "tms-admin";
  }
  if (names.has("tms-manager") || names.has("manager")) {
    return "tms-manager";
  }
  if (names.has("tms-operator")) {
    return "tms-operator";
  }
  return "tms-user";
}

async function syncUserRealmRole(
  adminToken: string,
  userId: string,
  targetRole: AdminUserRole,
): Promise<void> {
  const [realmRolesRes, currentRolesRes] = await Promise.all([
    fetch(`${KEYCLOAK_URL}/admin/realms/${KEYCLOAK_REALM}/roles`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      cache: "no-store",
    }),
    fetch(
      `${KEYCLOAK_URL}/admin/realms/${KEYCLOAK_REALM}/users/${userId}/role-mappings/realm`,
      {
        headers: { Authorization: `Bearer ${adminToken}` },
        cache: "no-store",
      },
    ),
  ]);

  if (!realmRolesRes.ok || !currentRolesRes.ok) {
    throw new Error("Không thể đồng bộ vai trò với Keycloak");
  }

  const allRoles = (await realmRolesRes.json()) as KeycloakRoleRep[];
  const currentRoles = (await currentRolesRes.json()) as KeycloakRoleRep[];

  const byName = new Map<string, KeycloakRoleRep>();
  for (const r of allRoles) {
    byName.set(r.name, { id: r.id, name: r.name });
  }

  const currentNames = new Set(currentRoles.map((r) => r.name));
  const managedPrivilegedNames = [
    "admin",
    "tms-admin",
    "tms admin",
    "tms-manager",
    "manager",
    "tms-operator",
  ];

  const desiredAddNames: string[] = [];
  const desiredRemoveNames: string[] = [];

  if (targetRole === "tms-admin") {
    if (byName.has("admin")) desiredAddNames.push("admin");
    if (byName.has("tms-admin")) desiredAddNames.push("tms-admin");
    desiredRemoveNames.push("tms-manager", "manager", "tms-operator");
  } else if (targetRole === "tms-manager") {
    if (byName.has("tms-manager")) desiredAddNames.push("tms-manager");
    desiredRemoveNames.push("admin", "tms-admin", "tms admin", "tms-operator");
  } else if (targetRole === "tms-operator") {
    if (byName.has("tms-operator")) desiredAddNames.push("tms-operator");
    desiredRemoveNames.push(
      "admin",
      "tms-admin",
      "tms admin",
      "tms-manager",
      "manager",
    );
  } else {
    if (byName.has("user")) desiredAddNames.push("user");
    desiredRemoveNames.push(...managedPrivilegedNames);
  }

  const toRemove = desiredRemoveNames
    .filter((name) => currentNames.has(name) && byName.has(name))
    .map((name) => byName.get(name)!);

  const toAdd = desiredAddNames
    .filter((name) => !currentNames.has(name) && byName.has(name))
    .map((name) => byName.get(name)!);

  const mappingUrl = `${KEYCLOAK_URL}/admin/realms/${KEYCLOAK_REALM}/users/${userId}/role-mappings/realm`;

  if (toRemove.length > 0) {
    const delRes = await fetch(mappingUrl, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(toRemove),
    });
    if (!delRes.ok) {
      throw new Error(`Không thể gỡ quyền cũ trên Keycloak (${delRes.status})`);
    }
  }

  if (toAdd.length > 0) {
    const addRes = await fetch(mappingUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(toAdd),
    });
    if (!addRes.ok) {
      throw new Error(`Không thể cấp quyền mới trên Keycloak (${addRes.status})`);
    }
  }
}

function transformKeycloakUser(
  kcUser: KeycloakUser,
  sets: {
    adminIds: Set<string>;
    managerIds: Set<string>;
    operatorIds: Set<string>;
  },
) {
  const isAdmin =
    sets.adminIds.has(kcUser.id) ||
    kcUser.realmRoles?.includes("tms-admin") ||
    kcUser.realmRoles?.includes("admin");
  const isManager =
    !isAdmin &&
    (sets.managerIds.has(kcUser.id) ||
      kcUser.realmRoles?.includes("tms-manager") ||
      kcUser.realmRoles?.includes("manager"));
  const isOperator =
    !isAdmin &&
    !isManager &&
    (sets.operatorIds.has(kcUser.id) ||
      kcUser.realmRoles?.includes("tms-operator"));

  const resolvedRole: AdminUserRole = isAdmin
    ? "tms-admin"
    : isManager
      ? "tms-manager"
      : isOperator
        ? "tms-operator"
        : "tms-user";

  return {
    id: kcUser.id,
    keycloak_id: kcUser.id,
    username: kcUser.username || "",
    first_name: kcUser.firstName || "",
    last_name: kcUser.lastName || "",
    email: kcUser.email || "",
    full_name:
      `${kcUser.firstName || ""} ${kcUser.lastName || ""}`.trim() ||
      kcUser.username,
    keycloak_role: resolvedRole,
    is_active: kcUser.enabled,
    email_verified: Boolean(kcUser.emailVerified),
    created_at: new Date(kcUser.createdTimestamp || Date.now()).toISOString(),
    updated_at: new Date(kcUser.createdTimestamp || Date.now()).toISOString(),
  };
}

export async function GET(request: NextRequest) {
  const identity = await getVerifiedAdminUser(request);
  if (!identity) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const searchParams = request.nextUrl.searchParams;
    const page = Number(searchParams.get("page")) || 1;
    const limit = Number(searchParams.get("limit")) || 20;
    const search = searchParams.get("search") || undefined;

    const adminToken = await getKeycloakServiceToken();
    const first = (page - 1) * limit;

    let usersEndpoint = `${KEYCLOAK_URL}/admin/realms/${KEYCLOAK_REALM}/users?first=${first}&max=${limit}`;
    if (search) {
      usersEndpoint += `&search=${encodeURIComponent(search)}`;
    }

    let countEndpoint = `${KEYCLOAK_URL}/admin/realms/${KEYCLOAK_REALM}/users/count`;
    if (search) {
      countEndpoint += `?search=${encodeURIComponent(search)}`;
    }

    const [response, countResponse, privilegeSets] = await Promise.all([
      fetch(usersEndpoint, {
        headers: {
          Authorization: `Bearer ${adminToken}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      }),
      fetch(countEndpoint, {
        headers: {
          Authorization: `Bearer ${adminToken}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      }),
      fetchAllPrivilegeSets(adminToken),
    ]);

    if (!response.ok) {
      throw new Error(`Không thể tải danh sách người dùng (${response.status})`);
    }

    const total = countResponse.ok ? await countResponse.json() : 0;
    const rawUsers = (await response.json()) as KeycloakUser[];
    const users = rawUsers.filter(
      (u) => !u.username?.startsWith("service-account-"),
    );

    return NextResponse.json({
      data: users.map((u) => transformKeycloakUser(u, privilegeSets)),
      total,
      page,
      limit,
    });
  } catch (error) {
    console.error("Error fetching users from Keycloak:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Không thể tải danh sách người dùng",
      },
      { status: 500 },
    );
  }
}

/**
 * Create a new user in Keycloak with initial password & role
 */
export async function POST(request: NextRequest) {
  const identity = await getVerifiedAdminUser(request);
  if (!identity) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const username = String(body.username || "").trim();
    const email = String(body.email || "").trim();
    const firstName = String(body.firstName || "").trim();
    const lastName = String(body.lastName || "").trim();
    const password = String(body.password || "");
    const temporaryPassword = Boolean(body.temporaryPassword);
    const enabled = body.enabled !== false;
    const role: AdminUserRole =
      body.role === "tms-admin" ||
      body.role === "tms-manager" ||
      body.role === "tms-operator"
        ? body.role
        : "tms-user";

    // Hierarchy check: Manager can only create Staff or Operations accounts
    if (
      identity.role === "tms-manager" &&
      (role === "tms-admin" || role === "tms-manager")
    ) {
      return NextResponse.json(
        {
          error:
            "Tài khoản Manager chỉ được phép tạo tài khoản cấp Nhân sự hoặc Điều hành",
        },
        { status: 403 },
      );
    }

    if (!username || username.length < 3) {
      return NextResponse.json(
        { error: "Username phải có ít nhất 3 ký tự" },
        { status: 400 },
      );
    }
    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Vui lòng nhập địa chỉ email hợp lệ" },
        { status: 400 },
      );
    }
    if (!password || password.length < 6) {
      return NextResponse.json(
        { error: "Mật khẩu khởi tạo phải có ít nhất 6 ký tự" },
        { status: 400 },
      );
    }

    const adminToken = await getKeycloakServiceToken();
    const createEndpoint = `${KEYCLOAK_URL}/admin/realms/${KEYCLOAK_REALM}/users`;

    const createRes = await fetch(createEndpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username,
        email,
        firstName,
        lastName,
        enabled,
        emailVerified: true,
        credentials: [
          {
            type: "password",
            value: password,
            temporary: temporaryPassword,
          },
        ],
      }),
    });

    if (createRes.status === 409) {
      return NextResponse.json(
        { error: "Username hoặc địa chỉ Email này đã tồn tại trên hệ thống" },
        { status: 409 },
      );
    }

    if (!createRes.ok) {
      const errBody = await createRes.json().catch(() => ({}));
      return NextResponse.json(
        {
          error:
            errBody.errorMessage ||
            errBody.error ||
            `Không thể tạo tài khoản (${createRes.status})`,
        },
        { status: createRes.status },
      );
    }

    const location = createRes.headers.get("location") || "";
    let createdUserId = location.split("/").pop() || "";

    if (!createdUserId) {
      const lookupRes = await fetch(
        `${createEndpoint}?username=${encodeURIComponent(username)}&exact=true`,
        { headers: { Authorization: `Bearer ${adminToken}` }, cache: "no-store" },
      );
      const found = (await lookupRes.json()) as KeycloakUser[];
      createdUserId = found[0]?.id || "";
    }

    if (createdUserId) {
      await syncUserRealmRole(adminToken, createdUserId, role);
    }

    const [userRes, privilegeSets] = await Promise.all([
      fetch(`${createEndpoint}/${createdUserId}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
        cache: "no-store",
      }),
      fetchAllPrivilegeSets(adminToken),
    ]);

    const kcUser = (await userRes.json()) as KeycloakUser;
    const transformed = transformKeycloakUser(kcUser, privilegeSets);

    await recordAdminAudit(identity, {
      action: "USER_CREATED",
      targetType: "user",
      targetId: createdUserId,
      targetLabel: `@${username} (${transformed.full_name})`,
      details: `Tạo tài khoản mới với vai trò ${getRoleVietnameseLabel(role)}${temporaryPassword ? " (mật khẩu tạm thời)" : ""}`,
    });

    return NextResponse.json(
      { success: true, data: transformed },
      { status: 201 },
    );
  } catch (error) {
    console.error("Error creating user:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Không thể tạo tài khoản mới",
      },
      { status: 500 },
    );
  }
}

/**
 * Update user information, active state & role with strict hierarchy enforcement:
 * - Admin (highest): manages everyone below; NEVER allowed to disable or demote self.
 * - Manager: manages lower roles (Operations / Staff) profile & roles; NEVER allowed to toggle enabled (lock/unlock) or touch Admin / Manager accounts.
 */
export async function PUT(request: NextRequest) {
  const identity = await getVerifiedAdminUser(request);
  if (!identity) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { userId, firstName, lastName, email, enabled, role } = body as {
      userId?: string;
      firstName?: string;
      lastName?: string;
      email?: string;
      enabled?: boolean;
      role?: AdminUserRole;
    };

    if (!userId) {
      return NextResponse.json(
        { error: "Thiếu mã định danh người dùng (userId)" },
        { status: 400 },
      );
    }

    const adminToken = await getKeycloakServiceToken();
    const updateEndpoint = `${KEYCLOAK_URL}/admin/realms/${KEYCLOAK_REALM}/users/${userId}`;

    const [currentRes, targetCurrentRole] = await Promise.all([
      fetch(updateEndpoint, {
        headers: { Authorization: `Bearer ${adminToken}` },
        cache: "no-store",
      }),
      getTargetEffectiveRole(adminToken, userId),
    ]);

    if (!currentRes.ok) {
      return NextResponse.json(
        { error: "Không tìm thấy người dùng trên Keycloak" },
        { status: 404 },
      );
    }
    const currentKcUser = (await currentRes.json()) as KeycloakUser;
    const isSelf = userId === identity.sub;

    // 1. Self-protection: NO ONE (including highest Admin) can turn off their own active status or change their own role
    if (isSelf) {
      if (enabled !== undefined && enabled !== currentKcUser.enabled) {
        return NextResponse.json(
          {
            error:
              "Không thể tự tắt trạng thái hoạt động của chính tài khoản bạn đang đăng nhập",
          },
          { status: 403 },
        );
      }
      if (role && role !== targetCurrentRole) {
        return NextResponse.json(
          {
            error: "Không thể tự thay đổi hoặc hạ vai trò của chính bạn",
          },
          { status: 403 },
        );
      }
    } else {
      // 2. Hierarchy protection when editing another user
      const callerRank = ROLE_RANK[identity.role];
      const targetRank = ROLE_RANK[targetCurrentRole];

      if (identity.role === "tms-manager") {
        if (targetRank >= callerRank) {
          return NextResponse.json(
            {
              error:
                "Tài khoản Manager không có quyền chỉnh sửa tài khoản cấp Admin hoặc Manager khác",
            },
            { status: 403 },
          );
        }
        if (enabled !== undefined && enabled !== currentKcUser.enabled) {
          return NextResponse.json(
            {
              error:
                "Chỉ tài khoản quyền cao nhất (Admin) mới có quyền khóa hoặc tắt trạng thái hoạt động",
            },
            { status: 403 },
          );
        }
        if (role && ROLE_RANK[role] >= callerRank) {
          return NextResponse.json(
            {
              error:
                "Tài khoản Manager chỉ được phép phân quyền cấp Nhân sự hoặc Điều hành",
            },
            { status: 403 },
          );
        }
      }
    }

    const updateData: Record<string, unknown> = {
      username: currentKcUser.username,
      firstName:
        firstName !== undefined ? firstName : currentKcUser.firstName || "",
      lastName:
        lastName !== undefined ? lastName : currentKcUser.lastName || "",
      email: email !== undefined ? email : currentKcUser.email || "",
      enabled:
        !isSelf && identity.role === "tms-admin" && enabled !== undefined
          ? enabled
          : currentKcUser.enabled,
      emailVerified: currentKcUser.emailVerified,
    };

    const response = await fetch(updateEndpoint, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updateData),
    });

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      return NextResponse.json(
        {
          error:
            errBody.errorMessage ||
            `Không thể cập nhật thông tin tài khoản (${response.status})`,
        },
        { status: response.status },
      );
    }

    if (
      !isSelf &&
      role &&
      (role === "tms-admin" ||
        role === "tms-manager" ||
        role === "tms-operator" ||
        role === "tms-user")
    ) {
      await syncUserRealmRole(adminToken, userId, role);
    }

    const [userResponse, privilegeSets] = await Promise.all([
      fetch(updateEndpoint, {
        headers: { Authorization: `Bearer ${adminToken}` },
        cache: "no-store",
      }),
      fetchAllPrivilegeSets(adminToken),
    ]);

    const updatedUser = (await userResponse.json()) as KeycloakUser;
    const transformed = transformKeycloakUser(updatedUser, privilegeSets);

    const changes: string[] = [];
    if (
      !isSelf &&
      identity.role === "tms-admin" &&
      enabled !== undefined &&
      enabled !== currentKcUser.enabled
    ) {
      changes.push(enabled ? "Mở khóa tài khoản" : "Tạm khóa tài khoản");
    }
    if (!isSelf && role && role !== targetCurrentRole) {
      changes.push(
        `Đổi vai trò: ${getRoleVietnameseLabel(targetCurrentRole)} → ${getRoleVietnameseLabel(transformed.keycloak_role)}`,
      );
    }
    if (
      (firstName !== undefined && firstName !== (currentKcUser.firstName || "")) ||
      (lastName !== undefined && lastName !== (currentKcUser.lastName || "")) ||
      (email !== undefined && email !== (currentKcUser.email || ""))
    ) {
      changes.push("Cập nhật hồ sơ/email");
    }

    await recordAdminAudit(identity, {
      action: role ? "USER_ROLE_OR_PROFILE_UPDATED" : "USER_UPDATED",
      targetType: "user",
      targetId: userId,
      targetLabel: `@${transformed.username} (${transformed.full_name})`,
      details: changes.join(" · ") || "Cập nhật thông tin tài khoản",
    });

    return NextResponse.json({
      success: true,
      data: transformed,
    });
  } catch (error) {
    console.error("Error updating user:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Không thể cập nhật tài khoản",
      },
      { status: 500 },
    );
  }
}

/**
 * Delete user (strictly respects Admin > Manager hierarchy and blocks self-deletion)
 */
export async function DELETE(request: NextRequest) {
  const identity = await getVerifiedAdminUser(request);
  if (!identity) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const userId = request.nextUrl.searchParams.get("id");
    if (!userId) {
      return NextResponse.json(
        { error: "Thiếu mã định danh người dùng (id)" },
        { status: 400 },
      );
    }

    if (userId === identity.sub) {
      return NextResponse.json(
        { error: "Không thể tự xóa chính tài khoản bạn đang đăng nhập" },
        { status: 403 },
      );
    }

    const adminToken = await getKeycloakServiceToken();
    const userUrl = `${KEYCLOAK_URL}/admin/realms/${KEYCLOAK_REALM}/users/${userId}`;

    const [targetRes, targetRole] = await Promise.all([
      fetch(userUrl, {
        headers: { Authorization: `Bearer ${adminToken}` },
        cache: "no-store",
      }),
      getTargetEffectiveRole(adminToken, userId),
    ]);

    if (
      identity.role === "tms-manager" &&
      ROLE_RANK[targetRole] >= ROLE_RANK["tms-manager"]
    ) {
      return NextResponse.json(
        {
          error:
            "Tài khoản Manager không có quyền xóa tài khoản cấp Admin hoặc Manager",
        },
        { status: 403 },
      );
    }

    const targetUser = targetRes.ok
      ? ((await targetRes.json()) as KeycloakUser)
      : null;

    const response = await fetch(userUrl, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${adminToken}` },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Không thể xóa tài khoản: ${response.statusText} ${errorText}`,
      );
    }

    await recordAdminAudit(identity, {
      action: "USER_DELETED",
      targetType: "user",
      targetId: userId,
      targetLabel: targetUser
        ? `@${targetUser.username} (${targetUser.email || ""})`
        : userId,
      details: `Đã xóa tài khoản (${getRoleVietnameseLabel(targetRole)}) khỏi Keycloak SSO`,
    });

    return NextResponse.json({
      success: true,
      message: "Đã xóa tài khoản thành công",
    });
  } catch (error) {
    console.error("Error deleting user:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Không thể xóa người dùng",
      },
      { status: 500 },
    );
  }
}
