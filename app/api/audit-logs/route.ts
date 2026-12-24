import { NextRequest, NextResponse } from "next/server";
import { getVerifiedAdminUser } from "@/lib/api-utils";
import {
  buildInternalSecretHeaders,
  fetchAllKeycloakUsersSummary,
  getKeycloakServiceToken,
  KEYCLOAK_REALM,
  KEYCLOAK_URL,
  TASK_SERVICE_URL,
} from "@/lib/admin-backend";

export interface UnifiedAuditEntry {
  id: string;
  source: "admin" | "workflow" | "sso";
  timestamp: string;
  actor: string;
  actionCode: string;
  actionLabel: string;
  target: string;
  details: string;
  severity: "info" | "success" | "warning" | "danger";
}

function describeAdminAction(code: string): {
  label: string;
  severity: UnifiedAuditEntry["severity"];
} {
  switch (code) {
    case "USER_CREATED":
      return { label: "Tạo tài khoản mới", severity: "success" };
    case "USER_ROLE_OR_PROFILE_UPDATED":
    case "USER_UPDATED":
      return { label: "Cập nhật tài khoản / Phân quyền", severity: "info" };
    case "USER_PASSWORD_RESET":
      return { label: "Đặt lại mật khẩu", severity: "warning" };
    case "USER_DELETED":
      return { label: "Xóa tài khoản", severity: "danger" };
    case "GROUP_OWNER_RESCUED":
      return { label: "Cứu hộ / Đổi Trưởng nhóm", severity: "warning" };
    case "GROUP_DELETED":
      return { label: "Xóa nhóm làm việc", severity: "danger" };
    default:
      return { label: code, severity: "info" };
  }
}

function describeWorkflowAction(code: string): {
  label: string;
  severity: UnifiedAuditEntry["severity"];
} {
  switch (code) {
    case "created":
      return { label: "Khởi tạo dự án / hạng mục", severity: "info" };
    case "submitted":
      return { label: "Nộp công việc chờ duyệt", severity: "info" };
    case "approved":
      return { label: "Phê duyệt hoàn thành", severity: "success" };
    case "rejected":
      return { label: "Yêu cầu chỉnh sửa lại", severity: "warning" };
    case "cascade_completed":
      return { label: "Hoàn tất đồng loạt hạng mục", severity: "success" };
    case "soft_deleted":
      return { label: "Chuyển công việc vào thùng rác", severity: "danger" };
    default:
      return { label: `Nghiệp vụ: ${code}`, severity: "info" };
  }
}

function describeKeycloakEvent(type: string): {
  label: string;
  severity: UnifiedAuditEntry["severity"];
} | null {
  switch (type) {
    case "LOGIN":
      return { label: "Đăng nhập SSO thành công", severity: "success" };
    case "LOGIN_ERROR":
      return { label: "Đăng nhập SSO thất bại", severity: "danger" };
    case "LOGOUT":
      return { label: "Đăng xuất phiên SSO", severity: "info" };
    case "REGISTER":
      return { label: "Đăng ký tài khoản mới", severity: "success" };
    case "UPDATE_PASSWORD":
      return { label: "Người dùng đổi mật khẩu", severity: "warning" };
    default:
      return null;
  }
}

export async function GET(request: NextRequest) {
  const identity = await getVerifiedAdminUser(request);
  if (!identity) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const [taskAuditRes, kcUsers, adminToken] = await Promise.all([
      fetch(`${TASK_SERVICE_URL}/tasks/hierarchy/admin/audit-logs?limit=80`, {
        headers: buildInternalSecretHeaders(identity),
        cache: "no-store",
      }).catch(() => null),
      fetchAllKeycloakUsersSummary(),
      getKeycloakServiceToken().catch(() => ""),
    ]);

    const userMap = new Map(kcUsers.map((u) => [u.id, u.username || u.fullName]));

    const taskFeed =
      taskAuditRes && taskAuditRes.ok
        ? ((await taskAuditRes.json()) as {
            adminLogs?: Array<{
              id: string;
              actorId: string;
              actorUsername: string;
              action: string;
              targetType: string;
              targetId?: string | null;
              targetLabel?: string | null;
              details?: string | null;
              createdAt: string;
            }>;
            workflowLogs?: Array<{
              id: string;
              action: string;
              previousStatus?: string | null;
              newStatus?: string | null;
              feedback?: string | null;
              performedBy: string;
              performedAt: string;
              taskId: string;
              taskTitle: string;
              taskType: string;
            }>;
          })
        : { adminLogs: [], workflowLogs: [] };

    let kcEvents: Array<{
      time: number;
      type: string;
      clientId?: string;
      userId?: string;
      ipAddress?: string;
      error?: string;
      details?: Record<string, string>;
    }> = [];

    if (adminToken) {
      const evRes = await fetch(
        `${KEYCLOAK_URL}/admin/realms/${KEYCLOAK_REALM}/events?max=60`,
        {
          headers: { Authorization: `Bearer ${adminToken}` },
          cache: "no-store",
        },
      ).catch(() => null);
      if (evRes && evRes.ok) {
        kcEvents = await evRes.json();
      }
    }

    const entries: UnifiedAuditEntry[] = [];

    for (const a of taskFeed.adminLogs || []) {
      const meta = describeAdminAction(a.action);
      entries.push({
        id: `adm-${a.id}`,
        source: "admin",
        timestamp: a.createdAt,
        actor: a.actorUsername ? `@${a.actorUsername}` : a.actorId.slice(0, 8),
        actionCode: a.action,
        actionLabel: meta.label,
        target: a.targetLabel || a.targetId || a.targetType,
        details: a.details || "",
        severity: meta.severity,
      });
    }

    for (const w of taskFeed.workflowLogs || []) {
      const meta = describeWorkflowAction(w.action);
      const actorName = userMap.get(w.performedBy);
      const transition =
        w.previousStatus || w.newStatus
          ? `${w.previousStatus || "mới"} → ${w.newStatus || ""}`
          : "";
      entries.push({
        id: `wf-${w.id}`,
        source: "workflow",
        timestamp: w.performedAt,
        actor: actorName ? `@${actorName}` : w.performedBy.slice(0, 8),
        actionCode: w.action,
        actionLabel: meta.label,
        target: w.taskTitle,
        details: [transition, w.feedback ? `Góp ý: ${w.feedback}` : ""]
          .filter(Boolean)
          .join(" · "),
        severity: meta.severity,
      });
    }

    kcEvents.forEach((ev, idx) => {
      const meta = describeKeycloakEvent(ev.type);
      if (!meta) return;
      const username =
        ev.details?.username ||
        (ev.userId ? userMap.get(ev.userId) : undefined) ||
        (ev.userId ? ev.userId.slice(0, 8) : "Khách");
      entries.push({
        id: `sso-${ev.time}-${idx}`,
        source: "sso",
        timestamp: new Date(ev.time).toISOString(),
        actor: username.startsWith("@") ? username : `@${username}`,
        actionCode: ev.type,
        actionLabel: meta.label,
        target: ev.clientId || "tms-realm",
        details: [
          ev.ipAddress ? `IP: ${ev.ipAddress}` : "",
          ev.error ? `Lỗi: ${ev.error}` : "",
        ]
          .filter(Boolean)
          .join(" · "),
        severity: meta.severity,
      });
    });

    entries.sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );

    return NextResponse.json({
      total: entries.length,
      data: entries.slice(0, 150),
    });
  } catch (error) {
    console.error("Error fetching unified audit logs:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Không thể tải nhật ký kiểm toán",
      },
      { status: 500 },
    );
  }
}
