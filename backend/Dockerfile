FROM node:20-alpine AS base
WORKDIR /app
RUN apk add --no-cache libc6-compat

FROM base AS deps
COPY package.json package-lock.json* ./
RUN npm ci

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM base AS runner
ENV NODE_ENV=production
WORKDIR /app
COPY --from=builder /app/.medusa/server ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/medusa-config.ts ./medusa-config.ts
COPY --from=builder /app/src ./src
COPY --from=builder /app/data ./data
COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN npm prune --omit=dev
RUN chmod +x ./docker-entrypoint.sh
RUN mkdir -p /app/uploads /app/static
EXPOSE 9000
CMD ["./docker-entrypoint.sh"]
