# =============================================================
# Stage 1: Dependencies Installation
# =============================================================
FROM node:24-alpine AS deps

WORKDIR /app

COPY package*.json ./
RUN npm ci

# =============================================================
# Stage 2: Next.js Production Build
# =============================================================
FROM node:24-alpine AS builder

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build-time environment variables for Next.js client bundling
ARG NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
ARG NEXT_PUBLIC_APP_NAME=SiddhaCare
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}
ENV NEXT_PUBLIC_APP_NAME=${NEXT_PUBLIC_APP_NAME}

ENV NODE_ENV=production
RUN npm run build

# =============================================================
# Stage 3: Production Runner
# =============================================================
FROM node:24-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Install production dependencies
COPY package*.json ./
RUN npm ci --omit=dev

# Copy build artifacts and assets
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public

# Run as non-root user
USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:3000 || exit 1

CMD ["npm", "run", "start", "--", "-p", "3000"]

