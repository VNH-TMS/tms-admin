export interface ServiceHealthItem {
  id: string;
  name: string;
  healthy: boolean;
  latencyMs: number;
  statusCode: number;
}

export interface AdminOverviewData {
  users: {
    total: number;
    active: number;
    locked: number;
  };
  groups: {
    total: number;
    activeMemberships: number;
    pendingInvitations: number;
    rescueNeeded: number;
  };
  tasks: {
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
  services: ServiceHealthItem[];
  recentAdminLogs: Array<{
    id: string;
    actorUsername: string;
    action: string;
    targetType: string;
    targetLabel?: string | null;
    details?: string | null;
    createdAt: string;
  }>;
  generatedAt: string;
}

export interface AdminGroupItem {
  id: string;
  name: string;
  description?: string | null;
  ownerId: string;
  ownerUsername: string;
  ownerFullName: string;
  ownerEmail: string;
  ownerExistsInKeycloak: boolean;
  ownerEnabled: boolean;
  needsRescue: boolean;
  inviteLinkEnabled: boolean;
  memberCount: number;
  members: Array<{
    id: string;
    userId: string;
    username: string;
    fullName: string;
    role: string;
    enabled: boolean;
    joinedAt: string;
  }>;
  stats: {
    projects: number;
    subtasks: number;
    tasks: number;
    completed: number;
    overdue: number;
    unassigned: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface AdminGroupsResponse {
  totalGroups: number;
  totalActiveMemberships: number;
  pendingInvitationsCount: number;
  rescueNeededCount: number;
  availableUsers: Array<{
    id: string;
    username: string;
    email: string;
    fullName: string;
    enabled: boolean;
  }>;
  data: AdminGroupItem[];
}

export interface AuditEntry {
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

export async function fetchAdminOverview(): Promise<AdminOverviewData> {
  const res = await fetch("/api/overview", { cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Không thể tải bảng tổng quan vận hành");
  }
  return data;
}

export async function fetchAdminGroups(): Promise<AdminGroupsResponse> {
  const res = await fetch("/api/groups", { cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Không thể tải danh sách nhóm làm việc");
  }
  return data;
}

export async function assignGroupOwner(
  groupId: string,
  payload: { newOwnerId: string; newOwnerUsername?: string },
): Promise<{ message: string }> {
  const res = await fetch(
    `/api/groups/${encodeURIComponent(groupId)}/assign-owner`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Không thể gán Trưởng nhóm mới");
  }
  return data;
}

export async function deleteAdminGroup(
  groupId: string,
): Promise<{ message: string }> {
  const res = await fetch(`/api/groups/${encodeURIComponent(groupId)}`, {
    method: "DELETE",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Không thể xóa nhóm làm việc");
  }
  return data;
}

export async function fetchUnifiedAuditLogs(): Promise<{
  total: number;
  data: AuditEntry[];
}> {
  const res = await fetch("/api/audit-logs", { cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Không thể tải nhật ký kiểm toán");
  }
  return data;
}
