# Traily client: Vite build, served by nginx as static files.
#
#   docker build --build-arg VITE_API_URL=http://<engine-host>:5000/api -t traily-client .
#   docker run -p 5173:80 traily-client
#
# Vite writes VITE_API_URL into the JavaScript, so a different Engine address needs a new build.
# It is the address the *browser* uses: a host name or IP reachable from every visitor's computer,
# not a Compose service name. The Engine's CLIENT_URL must be the address the client is opened at.
FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL
RUN test -n "$VITE_API_URL" || { echo "Missing --build-arg VITE_API_URL=http://<engine-host>:5000/api"; exit 1; }
RUN npm run build

FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q --spider http://127.0.0.1/ || exit 1
