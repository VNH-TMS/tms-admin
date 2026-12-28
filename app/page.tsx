"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ThemeLocaleControls,
  useThemeLocale,
} from "./components/ThemeLocaleContext";
import styles from "./page.module.css";

type Banner = {
  kind: "idle" | "success" | "error";
  message: string;
};

export default function Home() {
  const { t } = useThemeLocale();
  const [banner, setBanner] = useState<Banner>({ kind: "idle", message: "" });
  const [isLoading, setIsLoading] = useState(false);
  const [isAuthed, setIsAuthed] = useState(false);

  const features = [
    {
      title: t(
        "Quản trị định danh Keycloak tập trung",
        "Centralized Keycloak Identity Management",
      ),
      description: t(
        "Tra cứu, cập nhật hồ sơ, kích hoạt hoặc thu hồi quyền truy cập SSO của toàn bộ nhân sự theo thời gian thực.",
        "Search, update profiles, activate, or revoke SSO access across your entire workforce in real time.",
      ),
    },
    {
      title: t(
        "Xác thực OAuth 2.0 + PKCE & JWKS",
        "OAuth 2.0 + PKCE & JWKS Security",
      ),
      description: t(
        "Mọi phiên quản trị đều được bảo vệ bằng cookie httpOnly và kiểm chứng chữ ký số RS256 qua Keycloak JWKS.",
        "Every administrative session is protected with httpOnly cookies and RS256 digital signature verification via Keycloak JWKS.",
      ),
    },
    {
      title: t(
        "Giám sát trao đổi & điều phối trực tuyến",
        "Live Workspace & Operations Oversight",
      ),
      description: t(
        "Kết nối tức thì với các phòng trò chuyện dự án, cứu hộ nhóm làm việc và tra cứu nhật ký kiểm toán.",
        "Connect instantly with project chat rooms, rescue orphaned workgroups, and inspect unified audit logs.",
      ),
    },
  ];

  const metrics = [
    {
      value: "OAuth 2.0",
      label: t("Chuẩn xác thực PKCE", "PKCE Auth Standard"),
    },
    {
      value: "RS256",
      label: t("Xác minh chữ ký JWKS", "JWKS Signature Verify"),
    },
    {
      value: "RBAC",
      label: t("Giới hạn vai trò Admin", "4-Tier Admin RBAC"),
    },
  ];

  useEffect(() => {
    const localizeAuthMessage = (raw: string): string => {
      const normalized = raw.trim();
      if (/account does not have admin access/i.test(normalized)) {
        return t(
          "Tài khoản của bạn không có quyền Quản trị viên (Admin / Manager). Vui lòng đăng nhập bằng tài khoản được cấp quyền.",
          "Your account does not have Administrator or Manager access. Please sign in with an authorized account.",
        );
      }
      if (/authentication failed|failed to exchange/i.test(normalized)) {
        return t(
          "Xác thực SSO không thành công hoặc phiên đăng nhập đã hết hạn. Vui lòng thử lại.",
          "SSO authentication failed or your session has expired. Please try again.",
        );
      }
      return normalized;
    };

    const checkAuth = async () => {
      try {
        const response = await fetch("/api/auth/status", { cache: "no-store" });
        const data = await response.json();
        setIsAuthed(Boolean(data.isAuthenticated));

        if (data.isAuthenticated) {
          window.location.href = "/dashboard";
          return;
        }

        const params = new URLSearchParams(window.location.search);
        const error = params.get("error");
        const success = params.get("success");

        if (error) {
          setBanner({
            kind: "error",
            message: localizeAuthMessage(decodeURIComponent(error)),
          });
        } else if (success && data.isAuthenticated) {
          setBanner({
            kind: "success",
            message: localizeAuthMessage(decodeURIComponent(success)),
          });
        }
      } catch (err) {
        console.error("Auth check failed:", err);
        setIsAuthed(false);
      }
    };

    void checkAuth();
  }, [t]);

  const handleStartLogin = async () => {
    setIsLoading(true);
    setBanner({ kind: "idle", message: "" });
    try {
      const response = await fetch("/api/auth/start", { cache: "no-store" });
      if (!response.ok) {
        throw new Error(
          t(
            "Không thể khởi tạo phiên đăng nhập SSO. Vui lòng kiểm tra kết nối máy chủ.",
            "Unable to initialize SSO login session. Please check server connectivity.",
          ),
        );
      }
      const { authUrl } = await response.json();
      if (!authUrl) {
        throw new Error(
          t("Phản hồi cấu hình SSO không hợp lệ.", "Invalid SSO configuration response."),
        );
      }
      window.location.href = authUrl;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : t(
              "Đã xảy ra lỗi trong quá trình kết nối SSO.",
              "An error occurred while connecting to SSO.",
            );
      setBanner({ kind: "error", message });
      setIsLoading(false);
    }
  };

  const bannerClassName =
    banner.kind === "success"
      ? styles.successBanner
      : banner.kind === "error"
        ? styles.errorBanner
        : styles.idleBanner;

  if (isAuthed) {
    return (
      <main className={styles.shell}>
        <section className={styles.formPanel} style={{ gridColumn: "1 / -1" }}>
          <div className={styles.topRightBar}>
            <ThemeLocaleControls />
          </div>
          <div className={styles.formShell}>
            {banner.kind !== "idle" && (
              <div className={bannerClassName} role="status" aria-live="polite">
                {banner.message}
              </div>
            )}
            <div className={styles.formHeader}>
              <p className={styles.formKicker}>
                {t("PHIÊN QUẢN TRỊ ĐANG HOẠT ĐỘNG", "ACTIVE ADMIN SESSION")}
              </p>
              <h2>{t("Đang mở bảng điều khiển", "Opening Admin Console")}</h2>
              <p>
                {t(
                  "Phiên đăng nhập quản trị viên của bạn đã được xác thực an toàn.",
                  "Your administrative session has been securely authenticated.",
                )}
              </p>
            </div>
            <div className={styles.actionStack}>
              <Link href="/dashboard" className={styles.primaryButtonLink}>
                <span>
                  {t("Vào Bảng điều khiển Quản trị", "Enter Admin Console")}
                </span>
              </Link>
              <button
                type="button"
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
                {t("Đăng xuất phiên hiện tại", "Sign out current session")}
              </button>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className={styles.shell}>
      <section className={styles.heroPanel}>
        <div className={styles.heroTop}>
          <div className={styles.brandRow}>
            <div className={styles.brandMark}>
              <img
                src="/logo.svg"
                alt="VNH-TMS"
                style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
              />
            </div>
            <span className={styles.brandName}>VNH-TMS</span>
            <span className={styles.adminPill}>ADMIN CONSOLE</span>
          </div>

          <div className={styles.heroIntro}>
            <p className={styles.eyebrow}>
              {t("TRUNG TÂM QUẢN TRỊ HỆ THỐNG", "ENTERPRISE SYSTEM ADMINISTRATION")}
            </p>
            <h1 className={styles.heroTitle}>
              {t(
                "Điều hành tài khoản, phân quyền SSO & bảo mật vận hành doanh nghiệp",
                "Identity governance, SSO role hierarchy & enterprise operations security",
              )}
            </h1>
            <p className={styles.heroCopy}>
              {t(
                "Cổng quản trị dành riêng cho Quản trị viên hệ thống VNH-TMS — kiểm soát vòng đời tài khoản nhân sự, trạng thái truy cập và kênh trao đổi nội bộ trên một giao diện thống nhất.",
                "Dedicated administration console for VNH-TMS — manage user lifecycles, role permissions, group rescues, and audit trails in one unified workspace.",
              )}
            </p>
          </div>

          <div className={styles.statGrid}>
            {metrics.map((metric) => (
              <article className={styles.statCard} key={metric.value}>
                <strong>{metric.value}</strong>
                <span>{metric.label}</span>
              </article>
            ))}
          </div>
        </div>

        <div className={styles.heroBottom}>
          <div className={styles.featureList}>
            {features.map((feature) => (
              <article className={styles.featureCard} key={feature.title}>
                <span className={styles.featureIcon} aria-hidden="true">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                </span>
                <div>
                  <h2>{feature.title}</h2>
                  <p>{feature.description}</p>
                </div>
              </article>
            ))}
          </div>

          <div className={styles.policyNote}>
            <strong>
              {t("Chính sách phân cấp quyền:", "Role Hierarchy Policy:")}
            </strong>{" "}
            {t("Chỉ tài khoản cấp", "Only accounts with")}{" "}
            <code>Admin</code>{" "}
            {t("(quyền cao nhất) hoặc", "(highest authority) or")}{" "}
            <code>Manager</code>{" "}
            {t(
              "trên Keycloak mới được phép truy cập cổng điều hành này.",
              "on Keycloak are permitted to access this console.",
            )}
          </div>
        </div>
      </section>

      <section className={styles.formPanel}>
        <div className={styles.topRightBar}>
          <ThemeLocaleControls />
        </div>

        <div className={styles.formShell}>
          {banner.kind !== "idle" ? (
            <div className={bannerClassName} role="alert" aria-live="polite">
              {banner.message}
            </div>
          ) : null}

          <div className={styles.formHeader}>
            <p className={styles.formKicker}>
              {t("XÁC THỰC QUẢN TRỊ VIÊN", "ADMINISTRATOR AUTHENTICATION")}
            </p>
            <h2>{t("Đăng nhập cổng Admin", "Sign in to Admin Console")}</h2>
            <p>
              {t(
                "Sử dụng tài khoản Quản trị viên Keycloak để truy cập bảng điều khiển và quản lý danh mục người dùng.",
                "Use your Keycloak Administrator or Manager account to access the dashboard and manage users.",
              )}
            </p>
          </div>

          <div className={styles.actionStack}>
            <button
              type="button"
              onClick={handleStartLogin}
              className={styles.primaryButton}
              disabled={isLoading}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <span>
                {isLoading
                  ? t("Đang chuyển hướng SSO…", "Redirecting to SSO…")
                  : t("Đăng nhập Quản trị qua SSO", "Sign in via Keycloak SSO")}
              </span>
            </button>

            <div className={styles.divider} aria-hidden="true">
              <span>{t("Chuyển cổng làm việc", "Switch portal")}</span>
            </div>

            <a
              href="https://app.clound.io.vn/"
              className={styles.secondaryButtonLink}
              rel="noopener noreferrer"
            >
              <span>
                {t(
                  "Mở cổng làm việc nhân sự (TMS Client)",
                  "Open Workforce Workspace (TMS Client)",
                )}
              </span>
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M7 17 17 7" />
                <path d="M7 7h10v10" />
              </svg>
            </a>
          </div>

          <div className={styles.securityBadgeRow}>
            <span className={styles.securityDot} aria-hidden="true" />
            <p className={styles.formHint}>
              {t(
                "Phiên làm việc được bảo vệ tự động bằng cookie",
                "Sessions are automatically protected with",
              )}{" "}
              <code>httpOnly</code>{" "}
              {t("& cơ chế chống giả mạo PKCE.", "cookies & PKCE anti-forgery.")}
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
