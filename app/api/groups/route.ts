import { NextRequest, NextResponse } from "next/server";
import { getVerifiedAdminUser } from "@/lib/api-utils";
import {
  buildInternalSecretHeaders,
  fetchAllKeycloakUsersSummary,
  GROUP_SERVICE_URL,
  TASK_SERVICE_URL,
} from "@/lib/admin-backend";

export async function GET(request: NextRequest) {
  const identity = await getVerifiedAdminUser(request);
  if (!identity) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const [groupsRes, taskOverviewRes, kcUsers] = await Promise.all([
      fetch(`${GROUP_SERVICE_URL}/groups/admin/all`, {
        headers: buildInternalSecretHeaders(identity),
        cache: "no-store",
      }),
      fetch(`${TASK_SERVICE_URL}/tasks/hierarchy/admin/overview`, {
        headers: buildInternalSecretHeaders(identity),
        cache: "no-store",
      }).catch(() => null),
      fetchAllKeycloakUsersSummary(),
    ]);

    if (!groupsRes.ok) {
      const errBody = await groupsRes.json().catch(() => ({}));
      return NextResponse.json(
        {
          error:
            errBody.message ||
            `Không thể tải danh sách nhóm (${groupsRes.status})`,
        },
        { status: groupsRes.status },
      );
    }

    const groupsPayload = (await groupsRes.json()) as {
      totalGroups: number;
      totalActiveMemberships: number;
      pendingInvitationsCount: number;
      data: Array<{
        id: string;
        name: string;
        description?: string | null;
        ownerId: string;
        inviteLinkEnabled: boolean;
        memberCount: number;
        members: Array<{
          id: string;
          userId: string;
          username?: string | null;
          role: string;
          joinedAt: string;
        }>;
        createdAt: string;
        updatedAt: string;
      }>;
    };

    const taskOverview =
      taskOverviewRes && taskOverviewRes.ok
        ? ((await taskOverviewRes.json()) as {
            groupStats?: Record<
              string,
              {
                projects: number;
                subtasks: number;
                tasks: number;
                completed: number;
                overdue: number;
                unassigned: number;
              }
            >;
          })
        : { groupStats: {} };

    const userMap = new Map(kcUsers.map((u) => [u.id, u]));

    const enrichedGroups = (groupsPayload.data || []).map((g) => {
      const kcOwner = userMap.get(g.ownerId);
      const memberOwner = g.members.find((m) => m.userId === g.ownerId);
      const ownerHealthy = Boolean(kcOwner && kcOwner.enabled && memberOwner);
      const stats = taskOverview.groupStats?.[g.id] || {
        projects: 0,
        subtasks: 0,
        tasks: 0,
        completed: 0,
        overdue: 0,
        unassigned: 0,
      };

      return {
        ...g,
        ownerUsername:
          kcOwner?.username || memberOwner?.username || g.ownerId.slice(0, 8),
        ownerFullName:
          kcOwner?.fullName || memberOwner?.username || "Tài khoản không xác định",
        ownerEmail: kcOwner?.email || "",
        ownerExistsInKeycloak: Boolean(kcOwner),
        ownerEnabled: kcOwner ? kcOwner.enabled : false,
        needsRescue: !ownerHealthy,
        members: g.members.map((m) => {
          const ku = userMap.get(m.userId);
          return {
            ...m,
            username: ku?.username || m.username || m.userId.slice(0, 8),
            fullName: ku?.fullName || m.username || m.userId.slice(0, 8),
            enabled: ku ? ku.enabled : true,
          };
        }),
        stats,
      };
    });

    const rescueNeededCount = enrichedGroups.filter((g) => g.needsRescue).length;

    return NextResponse.json({
      totalGroups: groupsPayload.totalGroups,
      totalActiveMemberships: groupsPayload.totalActiveMemberships,
      pendingInvitationsCount: groupsPayload.pendingInvitationsCount,
      rescueNeededCount,
      availableUsers: kcUsers.filter((u) => u.enabled),
      data: enrichedGroups,
    });
  } catch (error) {
    console.error("Error fetching admin groups:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Không thể tải danh sách nhóm làm việc",
      },
      { status: 500 },
    );
  }
}
