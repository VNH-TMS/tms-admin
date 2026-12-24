import { NextRequest, NextResponse } from "next/server";
import { getVerifiedAdminUser } from "@/lib/api-utils";
import {
  buildInternalSecretHeaders,
  CHAT_SERVICE_URL,
  fetchAllKeycloakUsersSummary,
  GROUP_SERVICE_URL,
  KEYCLOAK_REALM,
  KEYCLOAK_URL,
  NOTIFICATION_SERVICE_URL,
  TASK_SERVICE_URL,
} from "@/lib/admin-backend";

async function probeService(
  id: string,
  name: string,
  url: string,
  headers?: Record<string, string>,
): Promise<{
  id: string;
  name: string;
  healthy: boolean;
  latencyMs: number;
  statusCode: number;
}> {
  const start = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(url, {
      headers,
      signal: controller.signal,
      cache: "no-store",
    });
    const latencyMs = Date.now() - start;
    // Any 2xx (or 401/404 when TCP/HTTP server responds cleanly on non-health root)
    const healthy = res.status >= 200 && res.status < 500;
    return {
      id,
      name,
      healthy,
      latencyMs,
      statusCode: res.status,
    };
  } catch {
    return {
      id,
      name,
      healthy: false,
      latencyMs: Date.now() - start,
      statusCode: 0,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(request: NextRequest) {
  const identity = await getVerifiedAdminUser(request);
  if (!identity) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const internalHeaders = buildInternalSecretHeaders(identity);

    const [
      kcUsers,
      groupsRes,
      taskOverviewRes,
      auditFeedRes,
      kcHealth,
      taskHealth,
      groupHealth,
      chatHealth,
      notifHealth,
    ] = await Promise.all([
      fetchAllKeycloakUsersSummary(),
      fetch(`${GROUP_SERVICE_URL}/groups/admin/all`, {
        headers: internalHeaders,
        cache: "no-store",
      }).catch(() => null),
      fetch(`${TASK_SERVICE_URL}/tasks/hierarchy/admin/overview`, {
        headers: internalHeaders,
        cache: "no-store",
      }).catch(() => null),
      fetch(`${TASK_SERVICE_URL}/tasks/hierarchy/admin/audit-logs?limit=10`, {
        headers: internalHeaders,
        cache: "no-store",
      }).catch(() => null),
      probeService(
        "keycloak",
        "Keycloak SSO",
        `${KEYCLOAK_URL}/realms/${KEYCLOAK_REALM}/.well-known/openid-configuration`,
      ),
      probeService(
        "tms-task",
        "Task Service",
        `${TASK_SERVICE_URL}/health`,
        internalHeaders,
      ),
      probeService(
        "tms-group",
        "Group Service",
        `${GROUP_SERVICE_URL}/health`,
        internalHeaders,
      ),
      probeService(
        "tms-chat",
        "Chat Service",
        `${CHAT_SERVICE_URL}/health`,
        internalHeaders,
      ),
      probeService(
        "tms-notification",
        "Notification Service",
        `${NOTIFICATION_SERVICE_URL}/health`,
        internalHeaders,
      ),
    ]);

    const humanUsers = kcUsers.filter(
      (u) => !u.username.startsWith("service-account-"),
    );
    const activeUsers = humanUsers.filter((u) => u.enabled).length;
    const lockedUsers = humanUsers.length - activeUsers;

    const groupsData =
      groupsRes && groupsRes.ok
        ? ((await groupsRes.json()) as {
            totalGroups: number;
            totalActiveMemberships: number;
            pendingInvitationsCount: number;
            data: Array<{
              id: string;
              ownerId: string;
              members: Array<{ userId: string }>;
            }>;
          })
        : {
            totalGroups: 0,
            totalActiveMemberships: 0,
            pendingInvitationsCount: 0,
            data: [],
          };

    const userMap = new Map(humanUsers.map((u) => [u.id, u]));
    const rescueNeededGroups = (groupsData.data || []).filter((g) => {
      const owner = userMap.get(g.ownerId);
      const inMembers = g.members.some((m) => m.userId === g.ownerId);
      return !owner || !owner.enabled || !inMembers;
    }).length;

    const taskOverview =
      taskOverviewRes && taskOverviewRes.ok
        ? ((await taskOverviewRes.json()) as {
            counts: {
              totalProjects: number;
              totalSubtasks: number;
              totalIndividualTasks: number;
              totalPersonalTasks: number;
              totalWorkItems: number;
              todoTasks: number;
              processingTasks: number;
              pendingApprovalTasks: number;
              completedTasks: number;
              overdueTasks: number;
              unassignedPoolCount: number;
              pendingProposalsCount: number;
            };
          })
        : {
            counts: {
              totalProjects: 0,
              totalSubtasks: 0,
              totalIndividualTasks: 0,
              totalPersonalTasks: 0,
              totalWorkItems: 0,
              todoTasks: 0,
              processingTasks: 0,
              pendingApprovalTasks: 0,
              completedTasks: 0,
              overdueTasks: 0,
              unassignedPoolCount: 0,
              pendingProposalsCount: 0,
            },
          };

    const auditFeed =
      auditFeedRes && auditFeedRes.ok
        ? ((await auditFeedRes.json()) as {
            adminLogs?: Array<{
              id: string;
              actorUsername: string;
              action: string;
              targetType: string;
              targetLabel?: string | null;
              details?: string | null;
              createdAt: string;
            }>;
          })
        : { adminLogs: [] };

    return NextResponse.json({
      users: {
        total: humanUsers.length,
        active: activeUsers,
        locked: lockedUsers,
      },
      groups: {
        total: groupsData.totalGroups,
        activeMemberships: groupsData.totalActiveMemberships,
        pendingInvitations: groupsData.pendingInvitationsCount,
        rescueNeeded: rescueNeededGroups,
      },
      tasks: taskOverview.counts,
      services: [kcHealth, taskHealth, groupHealth, chatHealth, notifHealth],
      recentAdminLogs: (auditFeed.adminLogs || []).slice(0, 6),
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Error generating admin overview:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Không thể tổng hợp số liệu vận hành",
      },
      { status: 500 },
    );
  }
}
