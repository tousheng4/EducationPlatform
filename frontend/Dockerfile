# Frontend Dockerfile
# Supports two targets:
#   dev  — Vite dev server (for Docker Compose development)
#   prod — Nginx serving static build output

# -------------------------------------------------------------------
# Stage: dev — used by docker-compose for local development
# -------------------------------------------------------------------
FROM node:20-alpine AS dev
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

# -------------------------------------------------------------------
# Stage: builder — builds production static files
# -------------------------------------------------------------------
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_API_BASE_URL=/api/v1
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
RUN npm run build

# -------------------------------------------------------------------
# Stage: prod — Nginx serving static build
# -------------------------------------------------------------------
FROM nginx:1.25-alpine AS prod
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
