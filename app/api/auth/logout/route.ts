import { NextResponse } from "next/server";
import { getSessionCookiePrefix } from "../../../../lib/keycloak";

export async function POST() {
  const cookiePrefix = getSessionCookiePrefix();
  const response = NextResponse.json({ message: "Logged out." });

  response.cookies.set(`${cookiePrefix}access_token`, "", { path: "/", maxAge: 0 });
  response.cookies.set(`${cookiePrefix}refresh_token`, "", { path: "/", maxAge: 0 });
  response.cookies.set(`${cookiePrefix}id_token`, "", { path: "/", maxAge: 0 });

  return response;
}
