import { NextResponse, NextRequest } from "next/server";
import {
  getSessionCookiePrefix,
  exchangeCodeForTokens,
  hasRequiredAdminRole,
  parseJwtPayload,
} from "../../../../lib/keycloak";

/**
 * Callback handler after admin authenticates with Keycloak
 * Keycloak redirects here with authorization code
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get("code");
  const error = searchParams.get("error");
  const codeVerifier = request.cookies.get("pkce_code_verifier")?.value;
  const baseUrl = (process.env.APP_BASE_URL || process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin).replace(/\/$/, "");

  console.log("[Admin Callback] Incoming auth response", {
    origin: request.nextUrl.origin,
    baseUrl,
    hasCode: !!code,
    hasError: !!error,
    hasCodeVerifier: !!codeVerifier,
  });

  // Check for errors from Keycloak
  if (error) {
    const errorDescription = searchParams.get("error_description") || "Authentication failed";
    console.error("[Admin Callback] Keycloak error", {
      error,
      errorDescription,
    });
    return NextResponse.redirect(
      new URL(`/?error=${encodeURIComponent(errorDescription)}`, baseUrl).toString()
    );
  }

  if (!code) {
    return NextResponse.redirect(
      new URL("/?error=No%20authorization%20code%20received", baseUrl).toString()
    );
  }

  if (!codeVerifier) {
    return NextResponse.redirect(
      new URL("/?error=Missing%20PKCE%20code%20verifier", baseUrl).toString()
    );
  }

  // Exchange code for tokens with PKCE
  const result = await exchangeCodeForTokens(code, `${baseUrl}/api/auth/callback`, codeVerifier);

  if (!result.ok) {
    console.error("[Admin Callback] Token exchange failed", {
      message: result.message,
      baseUrl,
    });
    return NextResponse.redirect(
      new URL(`/?error=${encodeURIComponent(result.message)}`, baseUrl).toString()
    );
  }

  // Create response that lands directly on the dashboard after a successful login
  const response = NextResponse.redirect(new URL("/dashboard", baseUrl));

  // Set session cookies
  const tokens = result.tokens as Record<string, unknown>;
  const cookiePrefix = getSessionCookiePrefix();
  const secure = process.env.NODE_ENV === "production";
  const accessToken = typeof tokens.access_token === "string" ? tokens.access_token : undefined;
  const refreshToken = typeof tokens.refresh_token === "string" ? tokens.refresh_token : undefined;
  const idToken = typeof tokens.id_token === "string" ? tokens.id_token : undefined;
  const expiresIn = typeof tokens.expires_in === "number" ? tokens.expires_in : undefined;
  const refreshExpiresIn =
    typeof tokens.refresh_expires_in === "number" ? tokens.refresh_expires_in : undefined;

  const roleToken = accessToken || idToken;
  // Debug: optionally log token payload (enable by setting DEBUG_AUTH=true in env)
  if (process.env.DEBUG_AUTH === "true" && roleToken) {
    const payload = parseJwtPayload(roleToken);
    console.log("[Admin Callback] Parsed token payload for debug:", {
      realm_access: payload?.realm_access?.roles ?? null,
      resource_access: payload?.resource_access ?? null,
    });
  }
  if (!roleToken || !hasRequiredAdminRole(roleToken)) {
    const denied = NextResponse.redirect(
      new URL("/?error=Account%20does%20not%20have%20admin%20access", baseUrl)
    );
    denied.cookies.delete("pkce_code_verifier");
    return denied;
  }

  if (accessToken) {
    response.cookies.set(`${cookiePrefix}access_token`, accessToken, {
      httpOnly: true,
      secure,
      sameSite: "lax",
      path: "/",
      maxAge: expiresIn,
    });
  }

  if (refreshToken) {
    response.cookies.set(`${cookiePrefix}refresh_token`, refreshToken, {
      httpOnly: true,
      secure,
      sameSite: "lax",
      path: "/",
      maxAge: refreshExpiresIn,
    });
  }

  if (idToken) {
    response.cookies.set(`${cookiePrefix}id_token`, idToken, {
      httpOnly: true,
      secure,
      sameSite: "lax",
      path: "/",
      maxAge: expiresIn,
    });
  }

  // Clear PKCE code_verifier cookie
  response.cookies.delete("pkce_code_verifier");

  return response;
}
