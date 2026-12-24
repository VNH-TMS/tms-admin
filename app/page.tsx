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
    title: "Quản trị định danh Keycloak tập trung",
    description:
      "Tra cứu, cập nhật hồ sơ, kích hoạt hoặc thu hồi quyền truy cập SSO của toàn bộ nhân sự theo thời gian thực.",
  },
  {
    title: "Xác thực OAuth 2.0 + PKCE & JWKS",
    description:
      "Mọi phiên quản trị đều được bảo vệ bằng cookie httpOnly và kiểm chứng chữ ký số RS256 qua Keycloak JWKS.",
  },
  {
    title: "Giám sát trao đổi & điều phối trực tuyến",
    description:
      "Kết nối tức thì với các phòng trò chuyện dự án ngay trên thanh điều hành của quản trị viên.",
  },
];

const metrics = [
  { value: "OAuth 2.0", label: "Chuẩn xác thực PKCE" },
  { value: "RS256", label: "Xác minh chữ ký JWKS" },
  { value: "RBAC", label: "Giới hạn vai trò Admin" },
];

function localizeAuthMessage(raw: string): string {
  const normalized = raw.trim();
  if (/account does not have admin access/i.test(normalized)) {
    return "Tài khoản của bạn không có quyền Quản trị viên (tms-admin). Vui lòng đăng nhập bằng tài khoản được cấp quyền.";
  }
  if (/authentication failed|failed to exchange/i.test(normalized)) {
    return "Xác thực SSO không thành công hoặc phiên đăng nhập đã hết hạn. Vui lòng thử lại.";
  }
  return normalized;
}

export default function Home() {
  const [banner, setBanner] = useState<Banner>({ kind: "idle", message: "" });
  const [isLoading, setIsLoading] = useState(false);
  const [isAuthed, setIsAuthed] = useState(false);

  useEffect(() => {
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
          setBanner({ kind: "error", message: localizeAuthMessage(decodeURIComponent(error)) });
        } else if (success && data.isAuthenticated) {
          setBanner({ kind: "success", message: localizeAuthMessage(decodeURIComponent(success)) });
        }
      } catch (err) {
        console.error("Auth check failed:", err);
        setIsAuthed(false);
      }
    };

    void checkAuth();
  }, []);

  const handleStartLogin = async () => {
    setIsLoading(true);
    setBanner({ kind: "idle", message: "" });
    try {
      const response = await fetch("/api/auth/start", { cache: "no-store" });
      if (!response.ok) {
        throw new Error("Không thể khởi tạo phiên đăng nhập SSO. Vui lòng kiểm tra kết nối máy chủ.");
      }
      const { authUrl } = await response.json();
      if (!authUrl) {
        throw new Error("Phản hồi cấu hình SSO không hợp lệ.");
      }
      window.location.href = authUrl;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Đã xảy ra lỗi trong quá trình kết nối SSO.";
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
          <div className={styles.formShell}>
            {banner.kind !== "idle" && (
              <div className={bannerClassName} role="status" aria-live="polite">
                {banner.message}
              </div>
            )}
            <div className={styles.formHeader}>
              <p className={styles.formKicker}>PHIÊN QUẢN TRỊ ĐANG HOẠT ĐỘNG</p>
              <h2>Đang mở bảng điều khiển</h2>
              <p>Phiên đăng nhập quản trị viên của bạn đã được xác thực an toàn.</p>
            </div>
            <div className={styles.actionStack}>
              <Link href="/dashboard" className={styles.primaryButtonLink}>
                <span>Vào Bảng điều khiển Quản trị</span>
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
                Đăng xuất phiên hiện tại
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
            <div className={styles.brandMark}>VNH</div>
            <span className={styles.brandName}>VNH-TMS</span>
            <span className={styles.adminPill}>ADMIN CONSOLE</span>
          </div>

          <div className={styles.heroIntro}>
            <p className={styles.eyebrow}>TRUNG TÂM QUẢN TRỊ HỆ THỐNG</p>
            <h1 className={styles.heroTitle}>
              Điều hành tài khoản, phân quyền SSO &amp; bảo mật vận hành doanh nghiệp
            </h1>
            <p className={styles.heroCopy}>
              Cổng quản trị dành riêng cho Quản trị viên hệ thống VNH-TMS — kiểm soát vòng đời tài
              khoản nhân sự, trạng thái truy cập và kênh trao đổi nội bộ trên một giao diện thống nhất.
            </p>
          </div>

          <div className={styles.statGrid}>
            {metrics.map((metric) => (
              <article className={styles.statCard} key={metric.label}>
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
            <strong>Chính sách phân cấp quyền:</strong> Chỉ tài khoản cấp{" "}
            <code>Admin</code> (quyền cao nhất) hoặc <code>Manager</code> trên Keycloak
            mới được phép truy cập cổng điều hành này.
          </div>
        </div>
      </section>

      <section className={styles.formPanel}>
        <div className={styles.formShell}>
          {banner.kind !== "idle" ? (
            <div className={bannerClassName} role="alert" aria-live="polite">
              {banner.message}
            </div>
          ) : null}

          <div className={styles.formHeader}>
            <p className={styles.formKicker}>XÁC THỰC QUẢN TRỊ VIÊN</p>
            <h2>Đăng nhập cổng Admin</h2>
            <p>
              Sử dụng tài khoản Quản trị viên Keycloak để truy cập bảng điều khiển và quản lý danh
              mục người dùng.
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
              <span>{isLoading ? "Đang chuyển hướng SSO…" : "Đăng nhập Quản trị qua SSO"}</span>
            </button>

            <div className={styles.divider} aria-hidden="true">
              <span>Chuyển cổng làm việc</span>
            </div>

            <a
              href="https://app.clound.io.vn/"
              className={styles.secondaryButtonLink}
              rel="noopener noreferrer"
            >
              <span>Mở cổng làm việc nhân sự (TMS Client)</span>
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
              Phiên làm việc được bảo vệ tự động bằng cookie <code>httpOnly</code> &amp; cơ chế chống
              giả mạo PKCE.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
