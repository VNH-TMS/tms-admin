"use client";

import { useEffect, useState } from "react";
import { ChatPanel } from "@/app/components/ChatPanel";

function userNameFromCookie(): string {
  const tokenNames = ["tms_admin_id_token", "tms_admin_access_token"];

  for (const name of tokenNames) {
    const tokenCookie = document.cookie
      .split("; ")
      .find((cookie) => cookie.startsWith(`${name}=`));
    if (!tokenCookie) continue;

    try {
      const token = tokenCookie.split("=").slice(1).join("=");
      const parts = token.split(".");
      if (parts.length >= 2 && parts[1]) {
        const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
        const payload = JSON.parse(atob(base64));
        const userName = payload.preferred_username || payload.name || payload.given_name;
        if (userName) return userName;
      }
    } catch {
      // ignore parse errors
    }
  }

  return "Admin";
}

export default function ChatPage() {
  const [userName, setUserName] = useState("Admin");

  useEffect(() => {
    setUserName(userNameFromCookie());
  }, []);

  return <ChatPanel userName={userName} fullPage />;
}
