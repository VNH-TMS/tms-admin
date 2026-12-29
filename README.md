# tms-admin

[![Next.js](https://img.shields.io/badge/Next.js-14.2.35-000000?logo=nextdotjs)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Auth](https://img.shields.io/badge/Auth-Keycloak%2026%20RBAC-4D4D4D)](#security--roles)
[![Docker](https://img.shields.io/badge/Deploy-Docker%20%7C%20GitHub%20Actions-2496ED?logo=docker&logoColor=white)](#cicd)

Enterprise administration console for **VNH-TMS**, providing centralized user management, role-based access control, group recovery operations, and unified audit logs.

---

## Architecture

```mermaid
flowchart LR
    A["Administrator"] --> AD["tms-admin (:3002)\nNext.js 14 App Router"]
    AD -->|"OIDC / Admin API"| KC["Keycloak 26.6"]
    AD -->|"x-internal-secret"| GR["tms-group (:3020)"]
    AD -->|"x-internal-secret"| TA["tms-task (:3010)"]
    AD -->|"x-internal-secret"| NO["tms-notification (:3040)"]
```

## Modules

| Module | Description |
| :--- | :--- |
| **System Overview** | Operational summary across users, active groups, and platform service health. |
| **User & RBAC Console** | Create users, assign 4-tier roles (`Admin > Manager > Operator > User`), reset passwords, and lock self-deactivation. |
| **Group Rescue** | List groups, reassign orphaned group ownership atomically, and clean up inactive groups. |
| **Unified Audit Logs** | Searchable administrative trail for security-sensitive actions across the platform. |
| **Enterprise UI** | Layered Slate / Royal Indigo theme, transparent vector Monogram V logo, Light/Dark mode, and VI/EN switcher. |

## Security & Roles

- **Role Hierarchy:** `Admin` → `Manager` → `Operator` → `User`.
- **Self-Protection:** Prevents administrators from accidentally deactivating or demoting their own active session.
- **Internal Service Calls:** Uses `x-internal-secret` header for privileged backend operations.

## Local Development

```bash
cp .env.example .env.local
pnpm install
pnpm dev      # http://localhost:3002
pnpm build    # Production build check
```

## CI/CD

GitHub Actions builds and pushes Docker images to Docker Hub on pushes to `develop` and `main` (PR checks scoped to `main`, with `concurrency` enabled to cancel superseded runs).
