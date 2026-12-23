import { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import DashboardLayout from "./DashboardLayout";
import UsersList from "./UsersList";
import { getSessionCookiePrefix, hasRequiredAdminRole } from "../../lib/keycloak";

export const metadata: Metadata = {
  title: "VNH-TMS Admin | Quản trị người dùng",
  description: "Quản lý danh sách tài khoản, phân quyền vai trò Keycloak và trạng thái truy cập hệ thống",
};

export default function DashboardPage() {
  const cookieStore = cookies();
  const cookiePrefix = getSessionCookiePrefix();
  const accessToken = cookieStore.get(`${cookiePrefix}access_token`)?.value;
  const idToken = cookieStore.get(`${cookiePrefix}id_token`)?.value;
  const roleToken = accessToken || idToken || "";
  const isAuthorized = !!(accessToken && roleToken && hasRequiredAdminRole(roleToken));

  if (!isAuthorized) {
    redirect("/?error=Account%20does%20not%20have%20admin%20access");
  }

  return (
    <DashboardLayout>
      <UsersList />
    </DashboardLayout>
  );
}
