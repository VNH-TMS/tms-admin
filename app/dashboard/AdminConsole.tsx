"use client";

import { useState } from "react";
import DashboardLayout from "./DashboardLayout";
import OverviewPanel, { AdminTabId } from "./OverviewPanel";
import UsersList from "./UsersList";
import GroupsAdminPanel from "./GroupsAdminPanel";
import AuditLogsPanel from "./AuditLogsPanel";

export default function AdminConsole() {
  const [activeTab, setActiveTab] = useState<AdminTabId>("overview");

  return (
    <DashboardLayout activeTab={activeTab} onSelectTab={setActiveTab}>
      {activeTab === "overview" && (
        <OverviewPanel onNavigateTab={setActiveTab} />
      )}
      {activeTab === "users" && <UsersList />}
      {activeTab === "groups" && <GroupsAdminPanel />}
      {activeTab === "audit" && <AuditLogsPanel />}
    </DashboardLayout>
  );
}
