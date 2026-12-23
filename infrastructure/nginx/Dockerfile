# Built from the repository root. Serves the dashboard's files and routes everything else.
FROM node:24-alpine AS dashboard
WORKDIR /app
ENV NG_CLI_ANALYTICS=false
COPY apps/admin-dashboard/package.json apps/admin-dashboard/package-lock.json ./
RUN npm ci
COPY apps/admin-dashboard/ ./
RUN npm run build

FROM nginx:1.29-alpine
COPY infrastructure/nginx/http.conf /etc/nginx/conf.d/00-http.conf
COPY infrastructure/nginx/snippets/ /etc/nginx/snippets/
COPY infrastructure/nginx/templates/ /etc/nginx/templates/
COPY --from=dashboard /app/dist/admin-dashboard/browser /usr/share/nginx/admin
RUN rm /etc/nginx/conf.d/default.conf
HEALTHCHECK --interval=15s --timeout=4s CMD wget -qO- http://127.0.0.1:8090/ || exit 1
