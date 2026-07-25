# Cash-Flow Copilot — container image for Hugging Face Spaces (Docker SDK).
# Next.js standalone server on port 7860 (HF's default app port).

# ---- build stage ----
FROM node:22-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# The frontend needs the backend URL at BUILD time (Next.js inlines NEXT_PUBLIC_*).
# Pass it: docker build --build-arg NEXT_PUBLIC_API_BASE=https://your-backend ...
ARG NEXT_PUBLIC_API_BASE
ENV NEXT_PUBLIC_API_BASE=$NEXT_PUBLIC_API_BASE
RUN npm run build

# ---- runtime stage ----
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=7860
ENV HOSTNAME=0.0.0.0

# Next.js standalone output: server.js + traced node_modules, plus static assets.
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static

USER node
EXPOSE 7860
CMD ["node", "server.js"]
