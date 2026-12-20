FROM node:24-alpine AS build
WORKDIR /app
COPY package.json ./
COPY public/ public/
COPY worker/ worker/
COPY scripts/build.mjs scripts/test.mjs scripts/test-storage.mjs scripts/test-docs.mjs scripts/test-tester.mjs scripts/test-features.mjs scripts/test-site.mjs scripts/test-sponsor.mjs scripts/
COPY vps/storage.mjs vps/storage.mjs
RUN node scripts/build.mjs && node scripts/test.mjs && node scripts/test-storage.mjs && node scripts/test-docs.mjs && node scripts/test-tester.mjs && node scripts/test-features.mjs && node scripts/test-site.mjs && node scripts/test-sponsor.mjs

FROM node:24-alpine
ENV NODE_ENV=production PORT=3100 DATA_DIR=/data/premades
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/dist/server/ dist/server/
COPY vps/ vps/
RUN mkdir -p /data/premades && chown -R node:node /data
USER node
EXPOSE 3100
CMD ["node", "vps/server.mjs"]
