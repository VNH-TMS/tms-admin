import { NextRequest, NextResponse } from "next/server";
import { getVerifiedAdminUser } from "@/lib/api-utils";
import {
  getKeycloakServiceToken,
  KEYCLOAK_REALM,
  KEYCLOAK_URL,
  recordAdminAudit,
} from "@/lib/admin-backend";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const identity = await getVerifiedAdminUser(request);
  if (!identity) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = params.id;
  if (!userId) {
    return NextResponse.json({ error: "Thiếu userId" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const newPassword = String(body.newPassword || "");
    const temporary = Boolean(body.temporary);

    if (!newPassword || newPassword.length < 6) {
      return NextResponse.json(
        { error: "Mật khẩu mới phải có ít nhất 6 ký tự" },
        { status: 400 },
      );
    }

    const adminToken = await getKeycloakServiceToken();
    const [userRes, rolesRes] = await Promise.all([
      fetch(`${KEYCLOAK_URL}/admin/realms/${KEYCLOAK_REALM}/users/${userId}`, {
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

    if (identity.role === "tms-manager" && userId !== identity.sub && rolesRes.ok) {
      const targetRoles = (await rolesRes.json()) as Array<{ name: string }>;
      const names = new Set(targetRoles.map((r) => r.name));
      const isTargetElevated =
        names.has("tms-admin") ||
        names.has("tms admin") ||
        names.has("admin") ||
        names.has("tms-manager") ||
        names.has("manager");
      if (isTargetElevated) {
        return NextResponse.json(
          {
            error:
              "Tài khoản Manager không được đặt lại mật khẩu của tài khoản Admin hoặc Manager khác",
          },
          { status: 403 },
        );
      }
    }

    const targetUser = userRes.ok
      ? ((await userRes.json()) as { username?: string; email?: string })
      : null;

    const resetRes = await fetch(
      `${KEYCLOAK_URL}/admin/realms/${KEYCLOAK_REALM}/users/${userId}/reset-password`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${adminToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "password",
          value: newPassword,
          temporary,
        }),
      },
    );

    if (!resetRes.ok) {
      const errBody = await resetRes.json().catch(() => ({}));
      return NextResponse.json(
        {
          error:
            errBody.error_description ||
            errBody.errorMessage ||
            `Không thể đặt lại mật khẩu (${resetRes.status})`,
        },
        { status: resetRes.status },
      );
    }

    await recordAdminAudit(identity, {
      action: "USER_PASSWORD_RESET",
      targetType: "user",
      targetId: userId,
      targetLabel: targetUser?.username
        ? `@${targetUser.username}`
        : userId,
      details: temporary
        ? "Đặt lại mật khẩu tạm thời (buộc đổi mật khẩu khi đăng nhập)"
        : "Đặt lại mật khẩu cố định cho người dùng",
    });

    return NextResponse.json({
      success: true,
      message: "Đã đặt lại mật khẩu thành công",
    });
  } catch (error) {
    console.error("Error resetting password:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Không thể đặt lại mật khẩu",
      },
      { status: 500 },
    );
  }
}
