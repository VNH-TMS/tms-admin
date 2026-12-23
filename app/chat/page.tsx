"use client";

import { useEffect, useState } from "react";
import { ChatPanel } from "@/app/components/ChatPanel";

export default function ChatPage() {
  const [userName, setUserName] = useState("Quản trị viên");

  useEffect(() => {
    let mounted = true;
    void fetch("/api/auth/me", { cache: "no-store" })
      .then(async (res) => (res.ok ? (res.json() as Promise<{ username?: string }>) : null))
      .then((data) => {
        if (mounted && data?.username) {
          setUserName(data.username);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  return <ChatPanel userName={userName} fullPage />;
}
