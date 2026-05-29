# TMS Admin Dashboard

Admin Dashboard for Task Management System (TMS).

## Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn

### Development

```bash
# Install dependencies
npm install

# Copy environment template
cp .env.example .env.local

# Start development server
npm run dev
```

Visit http://localhost:3000

### Build

```bash
# Build for production
npm run build

# Start production server
npm start
```

### Code Quality

```bash
# Lint code
npm run lint

# Type check
npm run type-check

# Format code
npm run format
```

## Docker

### Build

```bash
docker build -t tms-admin:local .
```

### Run

```bash
docker run -p 3000:3000 \
  -e NEXT_PUBLIC_GATEWAY_URL=http://localhost:3001 \
  -e NEXT_PUBLIC_KEYCLOAK_URL=http://localhost:8081/auth \
  tms-admin:local
```

## Environment Variables

| Variable                         | Default                      | Purpose            |
| -------------------------------- | ---------------------------- | ------------------ |
| `NEXT_PUBLIC_GATEWAY_URL`        | `http://localhost:3001`      | TMS Gateway URL    |
| `NEXT_PUBLIC_KEYCLOAK_URL`       | `http://localhost:8081/auth` | Keycloak Auth URL  |
| `NEXT_PUBLIC_KEYCLOAK_REALM`     | `tms`                        | Keycloak Realm     |
| `NEXT_PUBLIC_KEYCLOAK_CLIENT_ID` | `tms-admin`                  | Keycloak Client ID |
| `NEXT_PUBLIC_API_URL`            | `http://localhost:3001/api`  | API Base URL       |
| `NODE_ENV`                       | `development`                | Environment        |

## Technologies

- **Next.js 14** - React framework
- **TypeScript** - Type safety
- **CSS Modules** - Component styling
- **ESLint** - Code linting
- **Prettier** - Code formatting
- **Docker** - Containerization

## Project Structure

```
.
├── app/
│   ├── api/health/       # Health check endpoint
│   ├── layout.tsx        # Root layout
│   ├── page.tsx          # Dashboard page
│   ├── page.module.css   # Page styles
│   ├── globals.css       # Global styles
│   └── favicon.ico
├── public/               # Static assets
├── .github/workflows/    # CI/CD pipeline
├── Dockerfile           # Production image
├── next.config.js       # Next.js config
├── tsconfig.json        # TypeScript config
├── package.json         # Dependencies
└── README.md
```

## CI/CD

GitHub Actions workflow automatically:

- Lints code on push
- Type checks TypeScript
- Builds Next.js app
- Builds Docker image
- Pushes to Docker Hub

Image tags:

- `develop` - from develop branch
- `latest` - from main branch
- `<commit-sha>` - specific commit

## Documentation

- [Setup Guide](../../TMS-DOCUMENTATION/guides/SETUP.md)
- [CI/CD Guide](../../TMS-DOCUMENTATION/guides/CI-CD-COMPLETE-SETUP.md)
- [Development Workflow](../../TMS-DOCUMENTATION/guides/DEVELOPMENT-WORKFLOW.md)

## Support

For issues or questions, check the TMS Documentation.
