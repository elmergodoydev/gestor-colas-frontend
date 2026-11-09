# Imagen del frontend React (Vite) servido por Nginx, que además actúa como
# proxy hacia el backend (gestorcolasbackend:8000) para /api, /ws y /admin.
# Se construye con la carpeta del código fuente como contexto:
#   docker build -f docker/Dockerfile --build-arg APP_BASE_PATH=/gestor-colas \
#     -t reposdocker.minsa.gob.pe/gestor-colas-frontend:1.0.0 frontend
FROM node:24-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Subdirectorio público con el que se compila la aplicación (p. ej. /gestor-colas).
ARG APP_BASE_PATH=/gestor-colas
ENV APP_BASE_PATH=${APP_BASE_PATH}

RUN npm run build

FROM nginx:alpine

LABEL maintainer="arquitectura_innovacion@minsa.gob.pe"

# La imagen oficial de Nginx procesa las plantillas con envsubst al arrancar
# (usa la variable de entorno APP_BASE_PATH del contenedor).
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
