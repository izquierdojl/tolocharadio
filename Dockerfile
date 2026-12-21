# syntax=docker/dockerfile:1

# Versión de Node. Por defecto sigue la línea 26 (último parche al construir);
# el workflow de imagen pasa la versión exacta para poder etiquetar la imagen.
ARG NODE_VERSION=26

# -- deps: instala dependencias de los workspaces ---------------------------
FROM node:${NODE_VERSION}-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY apps/desktop/package.json apps/desktop/package.json
RUN apk add --no-cache python3 make g++ \
  && npm ci

# -- build: compila la API y la web -----------------------------------------
FROM deps AS build
WORKDIR /app
COPY tsconfig*.json ./
COPY apps apps
RUN npm run build \
  && npm prune --omit=dev

# -- runtime: imagen final del servicio --------------------------------------
FROM node:${NODE_VERSION}-alpine AS runtime
ENV NODE_ENV=production \
    PORT=3000 \
    DATABASE_PATH=/data/tolocharadio.db \
    STATIC_DIR=/app/apps/web/dist
WORKDIR /app
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY --from=build /app/apps/api/package.json ./apps/api/package.json
COPY --from=build /app/apps/api/drizzle ./apps/api/drizzle
COPY --from=build /app/apps/web/dist ./apps/web/dist
COPY --from=build /app/node_modules ./node_modules
# La imagen oficial node:* -alpine suele ir por detrás de los parches de
# seguridad de Alpine (p. ej. busybox con CVE corregido en 3.25). Actualizar
# aquí evita que el escaneo Trivy del release bloquee la publicación.
RUN apk upgrade --no-cache \
  && apk add --no-cache su-exec \
  && rm -rf /usr/local/lib/node_modules/npm \
            /usr/local/lib/node_modules/corepack \
            /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
            /opt/yarn* \
  && mkdir -p /data \
  && chown -R node:node /app /data
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh
# El entrypoint arranca como root para fijar permisos en el volumen /data y
# despues baja privilegios a node antes de lanzar la aplicacion.
ENTRYPOINT ["docker-entrypoint.sh"]
EXPOSE 3000
VOLUME ["/data"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/v1/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "apps/api/dist/index.js"]