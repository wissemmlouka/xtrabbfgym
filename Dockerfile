FROM node:26-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:26-slim
WORKDIR /app
ENV NODE_ENV=production DB_FILE=/data/leads.db
COPY --from=build /app/dist ./dist
COPY package.json server.mjs ./
COPY lib ./lib
RUN mkdir /data && chown node /data
USER node
VOLUME /data
EXPOSE 4173
CMD ["node", "server.mjs"]
