FROM node:24.24.0-bookworm-slim AS build
WORKDIR /build
ARG VCS_REF=unknown
COPY package.json ./
COPY lib/exercise-data.ts ./lib/exercise-data.ts
COPY api/src ./api/src
COPY api/scripts/build.mjs ./api/scripts/build.mjs
RUN VCS_REF=${VCS_REF} node api/scripts/build.mjs

FROM node:24.24.0-bookworm-slim AS runtime
ARG VCS_REF=unknown
LABEL org.opencontainers.image.title="Forge local training API" \
      org.opencontainers.image.source="https://github.com/ilhomnematov21-lang/Forge" \
      org.opencontainers.image.revision=${VCS_REF}
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080 DATABASE_PATH=/data/forge.sqlite
WORKDIR /app
RUN mkdir /data && chown node:node /data
COPY --from=build --chown=node:node /build/api/dist ./
USER node
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:8080/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"
CMD ["node", "server.mjs"]
