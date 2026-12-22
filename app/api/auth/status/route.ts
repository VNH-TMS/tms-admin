import { NextResponse, NextRequest } from "next/server";
import { getSessionCookiePrefix, verifyAndCheckAdminRole } from "../../../../lib/keycloak";

/**
 * API endpoint to check if admin is authenticated
 * Cryptographically verifies JWT signature & required admin role (AUTH-07)
 */
export async function GET(request: NextRequest) {
  const cookiePrefix = getSessionCookiePrefix();
  const accessToken = request.cookies.get(`${cookiePrefix}access_token`)?.value || "";
  const isAuthenticated = accessToken ? await verifyAndCheckAdminRole(accessToken) : false;

  return NextResponse.json({
    isAuthenticated,
  });
}
