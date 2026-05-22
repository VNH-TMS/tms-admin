import { NextResponse, NextRequest } from "next/server";
import { getSessionCookiePrefix } from "../../../../lib/keycloak";

/**
 * API endpoint to check if admin is authenticated
 * Called by client to verify session status via httpOnly cookies
 */
export async function GET(request: NextRequest) {
  const cookiePrefix = getSessionCookiePrefix();
  const accessTokenCookie = request.cookies.get(`${cookiePrefix}access_token`);
  const idTokenCookie = request.cookies.get(`${cookiePrefix}id_token`);

  const isAuthenticated = !!(accessTokenCookie && idTokenCookie);

  return NextResponse.json({
    isAuthenticated,
  });
}
