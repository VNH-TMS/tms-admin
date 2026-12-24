import { VerifiedAdminIdentity } from "./keycloak";

export const KEYCLOAK_URL =
  process.env.NEXT_PUBLIC_KEYCLOAK_URL || "https://auth.clound.io.vn/auth";
export const KEYCLOAK_REALM = process.env.NEXT_PUBLIC_KEYCLOAK_REALM || "tms";
export const KEYCLOAK_ADMIN_CLIENT_ID =
  process.env.KEYCLOAK_ADMIN_CLIENT_ID ||
  process.env.NEXT_PUBLIC_KEYCLOAK_CLIENT_ID ||
  "tms-admin";
export const KEYCLOAK_ADMIN_CLIENT_SECRET =
  process.env.KEYCLOAK_ADMIN_CLIENT_SECRET ||
  process.env.KEYCLOAK_CLIENT_SECRET ||
  "";

export const TASK_SERVICE_URL =
  process.env.TASK_SERVICE_URL || "http://tms-task:3010";
export const GROUP_SERVICE_URL =
  process.env.GROUP_SERVICE_URL || "http://tms-group:3020";
export const CHAT_SERVICE_URL =
  process.env.CHAT_SERVICE_URL || "http://tms-chat:3050";
export const NOTIFICATION_SERVICE_URL =
  process.env.NOTIFICATION_SERVICE_URL || "http://tms-notification:3040";

export async function getKeycloakServiceToken(): Promise<string> {
  if (!KEYCLOAK_ADMIN_CLIENT_SECRET) {
    throw new Error(
      "KEYCLOAK_ADMIN_CLIENT_SECRET is required for Keycloak Admin API access",
    );
  }

  const tokenEndpoint = `${KEYCLOAK_URL}/realms/${KEYCLOAK_REALM}/protocol/openid-connect/token`;
  const params = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: KEYCLOAK_ADMIN_CLIENT_ID,
    client_secret: KEYCLOAK_ADMIN_CLIENT_SECRET,
  });

  const response = await fetch(tokenEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
    cache: "no-store",
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(
      `Keycloak token error (${response.status}): ${errBody.error || response.statusText}`,
    );
  }

  const data = await response.json();
  return data.access_token;
}

export function buildInternalSecretHeaders(
  identity?: VerifiedAdminIdentity | null,
): Record<string, string> {
  return {
    "Content-Type": "application/json",
    "x-internal-secret": process.env.INTERNAL_SECRET || "",
    ...(identity
      ? {
          "x-user-id": identity.sub,
          "x-user-name": identity.username,
        }
      : {}),
  };
}

export async function recordAdminAudit(
  identity: VerifiedAdminIdentity,
  entry: {
    action: string;
    targetType: "user" | "group" | "system";
    targetId?: string | null;
    targetLabel?: string | null;
    details?: string | null;
  },
): Promise<void> {
  try {
    await fetch(`${TASK_SERVICE_URL}/tasks/hierarchy/admin/audit-logs`, {
      method: "POST",
      headers: buildInternalSecretHeaders(identity),
      body: JSON.stringify({
        actorId: identity.sub,
        actorUsername: identity.username,
        action: entry.action,
        targetType: entry.targetType,
        targetId: entry.targetId || null,
        targetLabel: entry.targetLabel || null,
        details: entry.details || null,
      }),
      cache: "no-store",
    });
  } catch (err) {
    console.warn("[AdminAudit] Failed to persist audit entry:", err);
  }
}

export async function fetchAllKeycloakUsersSummary(): Promise<
  Array<{
    id: string;
    username: string;
    email: string;
    fullName: string;
    enabled: boolean;
  }>
> {
  try {
    const adminToken = await getKeycloakServiceToken();
    const res = await fetch(
      `${KEYCLOAK_URL}/admin/realms/${KEYCLOAK_REALM}/users?first=0&max=300`,
      {
        headers: {
          Authorization: `Bearer ${adminToken}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      },
    );
    if (!res.ok) return [];
    const list = (await res.json()) as Array<{
      id: string;
      username?: string;
      email?: string;
      firstName?: string;
      lastName?: string;
      enabled?: boolean;
    }>;
    return list.map((u) => ({
      id: u.id,
      username: u.username || "",
      email: u.email || "",
      fullName:
        `${u.firstName || ""} ${u.lastName || ""}`.trim() ||
        u.username ||
        u.id.slice(0, 8),
      enabled: u.enabled !== false,
    }));
  } catch {
    return [];
  }
}
