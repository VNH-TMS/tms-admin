"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "./DashboardLayout";
import OverviewPanel, { AdminTabId } from "./OverviewPanel";
import UsersList from "./UsersList";
import GroupsAdminPanel from "./GroupsAdminPanel";
import AuditLogsPanel from "./AuditLogsPanel";

export default function AdminConsole() {
  const [activeTab, setActiveTab] = useState<AdminTabId>("overview");
  const [currentUserId, setCurrentUserId] = useState("");
  const [currentUserName, setCurrentUserName] = useState("Admin");
  const [currentUserRole, setCurrentUserRole] = useState<
    "tms-admin" | "tms-manager"
  >("tms-admin");

  useEffect(() => {
    let mounted = true;
    void fetch("/api/auth/me", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return null;
        return res.json() as Promise<{
          id?: string;
          username?: string;
          role?: "tms-admin" | "tms-manager";
        }>;
      })
      .then((data) => {
        if (!mounted || !data) return;
        if (data.id) setCurrentUserId(data.id);
        if (data.username) setCurrentUserName(data.username);
        if (data.role) setCurrentUserRole(data.role);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <DashboardLayout
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      currentRole={currentUserRole}
      userName={currentUserName}
    >
      {activeTab === "overview" && (
        <OverviewPanel onNavigateTab={setActiveTab} />
      )}
      {activeTab === "users" && (
        <UsersList
          currentUserId={currentUserId}
          currentUserRole={currentUserRole}
        />
      )}
      {activeTab === "groups" && <GroupsAdminPanel />}
      {activeTab === "audit" && <AuditLogsPanel />}
    </DashboardLayout>
  );
}
