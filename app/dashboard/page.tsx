import { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import AdminConsole from "./AdminConsole";
import { getSessionCookiePrefix, hasRequiredAdminRole } from "../../lib/keycloak";

export const metadata: Metadata = {
  title: "VNH-TMS Admin | Trung tâm Quản trị Hệ thống",
  description:
    "Điều hành tổng quan hệ thống, quản lý tài khoản SSO Keycloak, cứu hộ nhóm làm việc và tra cứu nhật ký kiểm toán",
};

export default function DashboardPage() {
  const cookieStore = cookies();
  const cookiePrefix = getSessionCookiePrefix();
  const accessToken = cookieStore.get(`${cookiePrefix}access_token`)?.value;
  const idToken = cookieStore.get(`${cookiePrefix}id_token`)?.value;
  const roleToken = accessToken || idToken || "";
  const isAuthorized = !!(
    accessToken &&
    roleToken &&
    hasRequiredAdminRole(roleToken)
  );

  if (!isAuthorized) {
    redirect("/?error=Account%20does%20not%20have%20admin%20access");
  }

  return <AdminConsole />;
}
