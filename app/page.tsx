"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import styles from "./page.module.css";

type Banner = {
  kind: "idle" | "success" | "error";
  message: string;
};

const features = [
  {
    title: "Admin-only access",
    description: "Only authorized administrators can access the TMS admin panel through Keycloak.",
  },
  {
    title: "Secure OAuth 2.0",
    description:
      "Authentication is handled via Keycloak's OAuth 2.0 Authorization Code Flow with PKCE.",
  },
  {
    title: "Session management",
    description: "Your session is secured with httpOnly cookies after authentication.",
  },
];

const metrics = [
  { value: "01", label: "Admin-only" },
  { value: "02", label: "OAuth 2.0" },
  { value: "03", label: "PKCE protection" },
];

async function startAuthFlow() {
  try {
    const response = await fetch("/api/auth/start");
    if (!response.ok) throw new Error("Failed to start auth flow");
    const { authUrl } = await response.json();
    window.location.href = authUrl;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Authentication error";
    alert(message);
  }
}

export default function Home() {
  const [banner, setBanner] = useState<Banner>({ kind: "idle", message: "" });
  const [isLoading, setIsLoading] = useState(false);
  const [isAuthed, setIsAuthed] = useState(false);

  useEffect(() => {
    // Check auth status via API (server can read httpOnly cookies)
    const checkAuth = async () => {
      try {
        const response = await fetch("/api/auth/status");
        const data = await response.json();
        setIsAuthed(data.isAuthenticated);
        
        // If authenticated, go straight to the dashboard (auto-redirect)
        if (data.isAuthenticated) {
          window.location.href = "/dashboard";
          return;
        }

        // Check for error/success from callback
        const params = new URLSearchParams(window.location.search);
        const error = params.get("error");
        const success = params.get("success");

        if (error) {
          setBanner({ kind: "error", message: decodeURIComponent(error) });
        } else if (success && data.isAuthenticated) {
          setBanner({ kind: "success", message: decodeURIComponent(success) });
        }
      } catch (err) {
        console.error("Auth check failed:", err);
        setIsAuthed(false);
      }
    };

    checkAuth();
  }, []);

  const bannerClassName =
    banner.kind === "success"
      ? styles.successBanner
      : banner.kind === "error"
        ? styles.errorBanner
        : styles.idleBanner;

  // If admin is already authenticated, show success message
  if (isAuthed) {
    return (
      <main className={styles.shell}>
        <div className={styles.ambientOne} aria-hidden="true" />
        <div className={styles.ambientTwo} aria-hidden="true" />
        <section className={styles.formPanel} style={{ gridColumn: "1 / -1" }}>
          <div className={styles.formShell}>
            {banner.kind !== "idle" && (
              <div className={styles[`${banner.kind}Banner`]} role="status" aria-live="polite">
                {banner.kind === "success" ? "✓ " : "✗ "}
                {banner.message}
              </div>
            )}
            <div className={styles.formHeader}>
              <h2>Admin Dashboard</h2>
              <p>Your admin session is active and secure.</p>
            </div>
            <div
              style={{
                display: "flex",
                gap: "1rem",
                justifyContent: "center",
                margin: "2rem 0",
                flexWrap: "wrap",
              }}
            >
              <Link href="/dashboard">
                <button className={styles.primaryButton}>📊 Go to Dashboard</button>
              </Link>
              <button
                onClick={async () => {
                  try {
                    await fetch("/api/auth/logout", { method: "POST" });
                    window.location.href = "/";
                  } catch (err) {
                    console.error("Logout failed:", err);
                  }
                }}
                className={styles.secondaryButton}
              >
                Sign Out
              </button>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className={styles.shell}>
      <div className={styles.ambientOne} aria-hidden="true" />
      <div className={styles.ambientTwo} aria-hidden="true" />

      <section className={styles.heroPanel}>
        <div className={styles.brandRow}>
          <div className={styles.brandMark}>TMS</div>
          <div>
            <p className={styles.eyebrow}>Admin access</p>
            <h1 className={styles.heroTitle}>TMS Admin Portal</h1>
          </div>
        </div>

        <p className={styles.heroCopy}>
          This admin portal requires authorized credentials. Sign in with your Keycloak account to
          access administrative functions and manage the TMS platform.
        </p>

        <div className={styles.statGrid}>
          {metrics.map((metric) => (
            <article className={styles.statCard} key={metric.label}>
              <strong>{metric.value}</strong>
              <span>{metric.label}</span>
            </article>
          ))}
        </div>

        <div className={styles.featureList}>
          {features.map((feature) => (
            <article className={styles.featureCard} key={feature.title}>
              <h2>{feature.title}</h2>
              <p>{feature.description}</p>
            </article>
          ))}
        </div>

        <div className={styles.noteCard}>
          <p className={styles.noteLabel}>Registration policy</p>
          <p>
            New administrator accounts must be provisioned by existing admins. Contact your system
            administrator if you need access to this portal. Only users granted admin privileges in
            Keycloak can sign in here.
          </p>
        </div>
      </section>

      <section className={styles.formPanel}>
        <div className={styles.formShell}>
          {banner.kind !== "idle" ? (
            <div className={bannerClassName} role="status" aria-live="polite">
              {banner.message}
            </div>
          ) : null}

          <div className={styles.formHeader}>
            <p className={styles.formKicker}>Authorized access only</p>
            <h2>Admin sign in</h2>
            <p>Sign in with your admin credentials via Keycloak.</p>
          </div>

          <div
            style={{
              display: "flex",
              gap: "1rem",
              justifyContent: "center",
              margin: "2rem 0",
            }}
          >
            <button
              onClick={() => {
                setIsLoading(true);
                startAuthFlow();
              }}
              className={styles.primaryButton}
              disabled={isLoading}
              style={{
                cursor: isLoading ? "not-allowed" : "pointer",
                opacity: isLoading ? 0.6 : 1,
              }}
            >
              {isLoading ? "Redirecting..." : "Sign in with Keycloak"}
            </button>
          </div>

          <p className={styles.formHint}>
            Your session will be secured with httpOnly cookies after authentication.
          </p>
        </div>
      </section>
    </main>
  );
}
