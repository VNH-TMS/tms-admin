const KEYCLOAK_URL = process.env.NEXT_PUBLIC_KEYCLOAK_URL || "https://auth.clound.io.vn/auth";
const KEYCLOAK_REALM = process.env.NEXT_PUBLIC_KEYCLOAK_REALM || "tms";
const KEYCLOAK_CLIENT_ID = process.env.NEXT_PUBLIC_KEYCLOAK_CLIENT_ID || "tms-admin";
const KEYCLOAK_CLIENT_SECRET = process.env.KEYCLOAK_CLIENT_SECRET || "";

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
  codeVerifier?: string,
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
      const error = await response.json().catch(() => ({ error_description: "Token exchange failed" }));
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
      const error = await response.json().catch(() => ({ error_description: "Authentication failed" }));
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
