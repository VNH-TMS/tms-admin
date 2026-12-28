import { createRemoteJWKSet, jwtVerify } from "jose";

const KEYCLOAK_URL =
  process.env.NEXT_PUBLIC_KEYCLOAK_URL ||
  (process.env.NODE_ENV === "production"
    ? "https://auth.clound.io.vn/auth"
    : "http://localhost:8080");
const KEYCLOAK_REALM = process.env.NEXT_PUBLIC_KEYCLOAK_REALM || "tms";
const KEYCLOAK_CLIENT_ID = process.env.NEXT_PUBLIC_KEYCLOAK_CLIENT_ID || "tms-admin";
const KEYCLOAK_CLIENT_SECRET = process.env.KEYCLOAK_CLIENT_SECRET || "";
const KEYCLOAK_ADMIN_ROLES =
  process.env.KEYCLOAK_ADMIN_ROLES ||
  "tms-admin,tms admin,admin,tms-manager,manager";

let jwksCache: ReturnType<typeof createRemoteJWKSet> | null = null;
function getKeycloakJwks() {
  if (!jwksCache) {
    const jwksUrl =
      process.env.KEYCLOAK_JWKS_URL ||
      `${KEYCLOAK_URL}/realms/${KEYCLOAK_REALM}/protocol/openid-connect/certs`;
    jwksCache = createRemoteJWKSet(new URL(jwksUrl));
  }
  return jwksCache;
}

type TokenExchangeResult = {
  ok: boolean;
  message: string;
  status: number;
  tokens?: {
    access_token: string;
    refresh_token: string;
    id_token: string;
    expires_in: number;
    refresh_expires_in: number;
  };
};

/**
 * Get the session cookie prefix for this app
 */
export function getSessionCookiePrefix(): string {
  return "tms_admin_";
}

/**
 * Exchange authorization code for access tokens
 */
export async function exchangeCodeForTokens(
  code: string,
  redirectUri: string,
  codeVerifier?: string
): Promise<TokenExchangeResult> {
  try {
    const tokenEndpoint = `${KEYCLOAK_URL}/realms/${KEYCLOAK_REALM}/protocol/openid-connect/token`;

    const params = new URLSearchParams();
    params.append("grant_type", "authorization_code");
    params.append("client_id", KEYCLOAK_CLIENT_ID);
    params.append("code", code);
    params.append("redirect_uri", redirectUri);

    if (KEYCLOAK_CLIENT_SECRET) {
      params.append("client_secret", KEYCLOAK_CLIENT_SECRET);
    }

    if (codeVerifier) {
      params.append("code_verifier", codeVerifier);
    }

    const response = await fetch(tokenEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ error_description: "Token exchange failed" }));
      return {
        ok: false,
        message: error.error_description || error.error || "Token exchange failed",
        status: response.status,
      };
    }

    const tokens = await response.json();

    return {
      ok: true,
      message: "Token exchange successful",
      status: 200,
      tokens: {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        id_token: tokens.id_token,
        expires_in: tokens.expires_in,
        refresh_expires_in: tokens.refresh_expires_in,
      },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Network error";
    return {
      ok: false,
      message,
      status: 500,
    };
  }
}

/**
 * Authenticate user with username and password using Keycloak's Token Endpoint
 * DEPRECATED: Use OAuth 2.0 Authorization Code Flow (getLoginUrl + exchangeCodeForTokens)
 */
export async function loginWithPassword(params: {
  username: string;
  password: string;
  rememberMe?: boolean;
}): Promise<TokenExchangeResult> {
  const { username, password } = params;
  try {
    const tokenEndpoint = `${KEYCLOAK_URL}/realms/${KEYCLOAK_REALM}/protocol/openid-connect/token`;

    const urlParams = new URLSearchParams();
    urlParams.append("grant_type", "password");
    urlParams.append("client_id", KEYCLOAK_CLIENT_ID);
    urlParams.append("username", username);
    urlParams.append("password", password);

    if (KEYCLOAK_CLIENT_SECRET) {
      urlParams.append("client_secret", KEYCLOAK_CLIENT_SECRET);
    }

    const response = await fetch(tokenEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: urlParams.toString(),
    });

    if (!response.ok) {
      const error = await response
        .json()
        .catch(() => ({ error_description: "Authentication failed" }));
      return {
        ok: false,
        message: error.error_description || error.error || "Authentication failed",
        status: response.status,
      };
    }

    const tokens = await response.json();

    return {
      ok: true,
      message: "Login successful",
      status: 200,
      tokens: {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        id_token: tokens.id_token,
        expires_in: tokens.expires_in,
        refresh_expires_in: tokens.refresh_expires_in,
      },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Network error";
    return {
      ok: false,
      message,
      status: 500,
    };
  }
}

/**
 * Register a new user in Keycloak
 * Note: Admin app does not support user registration - only login
 */
export async function registerKeycloakUser(_params: {
  fullName: string;
  username: string;
  email: string;
  password: string;
}): Promise<TokenExchangeResult> {
  return {
    ok: false,
    message: "Registration is not available in the admin application",
    status: 403,
  };
}

type JwtPayload = {
  realm_access?: {
    roles?: string[];
  };
  resource_access?: Record<string, { roles?: string[] }>;
};

function parseJwtPayload(token: string): JwtPayload | null {
  try {
    const [, payload] = token.split(".");
    if (!payload) return null;

    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    const json = Buffer.from(padded, "base64").toString("utf8");
    return JSON.parse(json) as JwtPayload;
  } catch {
    return null;
  }
}

export { parseJwtPayload };

function extractPayloadRoleSet(payload: JwtPayload | null): Set<string> {
  if (!payload) return new Set();
  const realmRoles = Array.isArray(payload.realm_access?.roles)
    ? (payload.realm_access?.roles ?? [])
    : [];
  const clientRoles = Array.isArray(payload.resource_access?.[KEYCLOAK_CLIENT_ID]?.roles)
    ? (payload.resource_access?.[KEYCLOAK_CLIENT_ID]?.roles ?? [])
    : [];
  return new Set<string>([...realmRoles, ...clientRoles]);
}

function resolvePortalRole(payload: JwtPayload | null): "tms-admin" | "tms-manager" | null {
  const roles = extractPayloadRoleSet(payload);
  if (roles.has("tms-admin") || roles.has("tms admin") || roles.has("admin")) {
    return "tms-admin";
  }
  if (roles.has("tms-manager") || roles.has("manager")) {
    return "tms-manager";
  }
  return null;
}

function payloadHasAdminRole(payload: JwtPayload | null): boolean {
  if (resolvePortalRole(payload) !== null) return true;

  const requiredRoles = KEYCLOAK_ADMIN_ROLES.split(",")
    .map((role) => role.trim())
    .filter(Boolean);

  if (requiredRoles.length === 0 || !payload) {
    return false;
  }

  const roles = extractPayloadRoleSet(payload);
  return requiredRoles.some((role) => roles.has(role));
}

export function hasRequiredAdminRole(token: string): boolean {
  return payloadHasAdminRole(parseJwtPayload(token));
}

export type VerifiedAdminIdentity = {
  sub: string;
  username: string;
  role: "tms-admin" | "tms-manager";
};

/**
 * Cryptographically verifies the JWT against Keycloak JWKS (RS256 + issuer + exp)
 * and confirms required admin/manager roles (AUTH-07).
 */
export async function verifyAdminToken(
  token: string,
): Promise<VerifiedAdminIdentity | null> {
  if (!token) return null;
  try {
    const issuer =
      process.env.KEYCLOAK_ISSUER || `${KEYCLOAK_URL}/realms/${KEYCLOAK_REALM}`;
    const { payload } = await jwtVerify(token, getKeycloakJwks(), {
      issuer,
      algorithms: ["RS256"],
    });
    const typedPayload = payload as unknown as JwtPayload;
    if (!payloadHasAdminRole(typedPayload)) {
      return null;
    }
    const sub = typeof payload.sub === "string" ? payload.sub : "";
    if (!sub) return null;
    const p = payload as Record<string, unknown>;
    const username =
      (typeof p.preferred_username === "string" && p.preferred_username) ||
      (typeof p.name === "string" && p.name) ||
      (typeof p.email === "string" && p.email) ||
      "admin";
    const resolvedRole = resolvePortalRole(typedPayload) || "tms-manager";
    return { sub, username, role: resolvedRole };
  } catch {
    return null;
  }
}

export async function verifyAndCheckAdminRole(token: string): Promise<boolean> {
  return (await verifyAdminToken(token)) !== null;
}
