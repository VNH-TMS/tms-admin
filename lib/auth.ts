/**
 * Check if admin user is authenticated (has session cookies)
 */
export function isAuthenticated(): boolean {
  if (typeof document === "undefined") return false;

  // Check if admin session cookies exist with correct prefix
  const cookies = document.cookie.split("; ");
  const hasAccessToken = cookies.some((cookie) => cookie.startsWith("tms_admin_access_token="));
  const hasIdToken = cookies.some((cookie) => cookie.startsWith("tms_admin_id_token="));

  return hasAccessToken && hasIdToken;
}

/**
 * Get access token from cookies
 */
export function getAccessToken(): string | null {
  if (typeof document === "undefined") return null;

  const cookies = document.cookie.split("; ");
  const tokenCookie = cookies.find((cookie) => cookie.startsWith("tms_admin_access_token="));

  const token = tokenCookie ? tokenCookie.split("=")[1] : undefined;
  return token || null;
}

/**
 * Logout: clear auth cookies
 */
export async function logout(): Promise<void> {
  // Clear admin cookies by setting maxAge to 0
  document.cookie = "tms_admin_access_token=; max-age=0; path=/";
  document.cookie = "tms_admin_refresh_token=; max-age=0; path=/";
  document.cookie = "tms_admin_id_token=; max-age=0; path=/";

  // Redirect to home
  window.location.href = "/";
}
