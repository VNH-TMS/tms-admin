import { NextResponse, NextRequest } from "next/server";
import { getSessionCookiePrefix, hasRequiredAdminRole } from "../../../../lib/keycloak";

/**
 * API endpoint to check if admin is authenticated
 * Called by client to verify session status via httpOnly cookies
 */
export async function GET(request: NextRequest) {
  const cookiePrefix = getSessionCookiePrefix();
  const accessTokenCookie = request.cookies.get(`${cookiePrefix}access_token`);
  const idTokenCookie = request.cookies.get(`${cookiePrefix}id_token`);

  const roleToken = accessTokenCookie?.value || idTokenCookie?.value || "";
  const isAuthenticated = !!(
    accessTokenCookie &&
    idTokenCookie &&
    roleToken &&
    hasRequiredAdminRole(roleToken)
  );

  return NextResponse.json({
    isAuthenticated,
  });
}
