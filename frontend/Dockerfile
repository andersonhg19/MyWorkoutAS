# MyWorkoutAS — web (Expo export) servida con `serve`.
# Multi-etapa, la MISMA versión fija de Node en las dos etapas, usuario no root y healthcheck (estándar 36).
# Node 22 LTS (Node 20 sin soporte desde 2026-04-30, OP-09), fijado por version exacta y digest;
# la misma linea que el CI (NODE_VERSION de .github/workflows/ci.yml) y que .nvmrc.
ARG NODE_VERSION=22.23.5-alpine3.24@sha256:1314fb30ec37592d5845e5a160d522c0e680972aa534549940b8d73bde88481a

FROM node:${NODE_VERSION} AS construccion
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Interruptores de la web (se fijan al construir): "si" los enciende. Ver .env.ejemplo.
ARG EXPO_PUBLIC_CONSEJOS=no
ARG EXPO_PUBLIC_PREGUNTAS_DE_SALUD=no
ENV TZ=America/Bogota EXPO_PUBLIC_CONSEJOS=${EXPO_PUBLIC_CONSEJOS} EXPO_PUBLIC_PREGUNTAS_DE_SALUD=${EXPO_PUBLIC_PREGUNTAS_DE_SALUD}
RUN npx expo export --platform web && test -f dist/serve.json

FROM node:${NODE_VERSION} AS servidor
ENV NODE_ENV=production TZ=America/Bogota
RUN npm install -g serve@14.2.4 --no-audit --no-fund && npm cache clean --force
WORKDIR /app
COPY --from=construccion --chown=node:node /app/dist ./dist
USER node
EXPOSE 3150
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3150/ >/dev/null || exit 1
CMD ["serve", "-s", "dist", "-l", "tcp://0.0.0.0:3150", "--no-clipboard"]
