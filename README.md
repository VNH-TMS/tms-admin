# tms-admin

Enterprise administration console for **VNH-TMS**, built with **Next.js 14 (App Router)**, **React**, and **TypeScript**.

## Key Features

- **Dashboard Overview:** Live health summary across platform services and key operational metrics.
- **User & RBAC Management:** Create users, manage 4-tier role hierarchy (`Admin > Manager > Operator > User`), reset passwords, and lock self-deactivation.
- **Group Rescue:** Inspect groups, rescue orphaned group ownership, and clean up inactive groups via internal endpoints.
- **Unified Audit Logs:** Centralized audit trail for administrative actions and security events.
- **UX & Branding:** Clean Slate/Royal Indigo design system with transparent vector Monogram V logo, Light/Dark mode toggle, and VI/EN language switcher.

## Tech Stack

- Next.js `14.2.35` (App Router)
- React, TypeScript, Tailwind CSS
- Keycloak OIDC (`tms-admin` client)

## Local Development

```bash
cp .env.example .env.local   # Configure local Keycloak & service URLs
pnpm install
pnpm dev                     # Runs on http://localhost:3002
```

## Build & Verify

```bash
pnpm build
```

## CI/CD

GitHub Actions builds and pushes the Docker image on pushes to `develop` and `main` (`concurrency` enabled, PR checks scoped to `main`).
