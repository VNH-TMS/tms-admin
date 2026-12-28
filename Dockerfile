# Build stage
FROM node:22-alpine AS builder

WORKDIR /app

# Enable corepack and pin pnpm for deterministic installs
RUN corepack enable && corepack prepare pnpm@10.26.2 --activate

# Copy package files
COPY package.json pnpm-lock.yaml* ./

# Install dependencies with pnpm
RUN pnpm install --frozen-lockfile

# Copy source code
COPY . .

# Build Next.js application
RUN pnpm run build

# Production stage
FROM node:22-alpine

WORKDIR /app

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Copy built application from builder
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nextjs -u 1001

USER nextjs

# Expose port
EXPOSE 3000

# Health check (respects runtime PORT env, defaults to 3000)
HEALTHCHECK --interval=30s --timeout=10s --start-period=20s --retries=3 \
    CMD node -e "const http=require('http'); const port=process.env.PORT||3000; const req=http.get('http://127.0.0.1:'+port+'/api/health', (res) => {res.resume(); res.on('end', () => process.exit(res.statusCode === 200 ? 0 : 1));}); req.on('error', () => process.exit(1)); req.setTimeout(5000, () => {req.destroy(); process.exit(1);});" || exit 1

# Start application
ENTRYPOINT ["dumb-init", "--"]
CMD ["npm", "start"]
