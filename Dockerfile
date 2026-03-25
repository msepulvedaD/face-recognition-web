FROM node:18-alpine AS deps

WORKDIR /app

ARG NPM_STRICT_SSL=true

COPY package*.json ./

RUN if [ "$NPM_STRICT_SSL" = "false" ]; then npm config set strict-ssl false; fi \
 && npm ci \
 && if [ "$NPM_STRICT_SSL" = "false" ]; then npm config delete strict-ssl; fi

FROM deps AS dev

WORKDIR /app

COPY . .

EXPOSE 3000

CMD ["npm", "start"]

FROM deps AS build

WORKDIR /app

COPY . .

RUN npm run build

FROM node:18-alpine AS prod

WORKDIR /app

ENV NODE_ENV=production

COPY --from=build /app/build ./build
COPY docker/frontend/start.sh /app/docker/frontend/start.sh
COPY docker/frontend/generate-runtime-config.js /app/docker/frontend/generate-runtime-config.js
COPY docker/frontend/server.js /app/docker/frontend/server.js

EXPOSE 8080

CMD ["sh", "/app/docker/frontend/start.sh"]
