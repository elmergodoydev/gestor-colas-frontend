# Frontend del Gestor de Colas de Consultorios

Aplicación web (React + Vite) para la administración de IPRESS, consultorios y monitores, la
pantalla del consultorio y el monitor de TV de llamados. En producción la sirve Nginx, que además
redirige `/api`, `/ws` (WebSockets) y `/admin` al backend.

## Estructura del repositorio

| Ruta | Contenido |
| :-- | :-- |
| `frontend/` | Código fuente React/Vite y `nginx.conf`. |
| `docker/` | Artefactos de despliegue (ver abajo). |
| `docs/` | Documentación (EETT, manuales). |

---

# Despliegue del contenedor — gestor-colas-frontend

## Ubicación del archivo Docker Compose

El archivo `docker-compose.yml` se encuentra en la siguiente ruta:

```
docker/docker-compose.yml
```

Artefactos en esa misma carpeta:

| Archivo | Contenido |
| :-- | :-- |
| `Dockerfile` | Imagen `gestor-colas-frontend`: compila con `node:24-alpine` y sirve con `nginx:alpine`. El subdirectorio público se fija al construir (`--build-arg APP_BASE_PATH`). |
| `docker-compose.yml` | Servicio `gestorcolasfrontend`, publica `15012:80`. Usa la red externa `red_gestor_colas` y monta en solo lectura los volúmenes `gestor_colas_static` y `gestor_colas_media` del backend. |
| `mcs-minsa/properties/gestor-colas-frontend.env` | Configuración que usa el contenedor (`APP_BASE_PATH`). No contiene credenciales. |

---

## Construcción y publicación de la imagen

Desde la raíz del repositorio (el contexto de construcción es la carpeta del código fuente):

```bash
docker build -f docker/Dockerfile \
  --build-arg APP_BASE_PATH=/gestor-colas \
  -t reposdocker.minsa.gob.pe/gestor-colas-frontend:1.0.0 frontend
docker push reposdocker.minsa.gob.pe/gestor-colas-frontend:1.0.0
```

> La imagen queda compilada para el subdirectorio indicado en `APP_BASE_PATH`. Si un ambiente
> publica la aplicación en otra ruta, se debe construir una imagen con ese valor.

---

## Pasos para el despliegue del contenedor

### 1. Desplegar primero el backend

El frontend depende del contenedor `gestorcolasbackend`, de la red `red_gestor_colas` y de los
volúmenes `gestor_colas_static` y `gestor_colas_media`. Seguir antes el README del repositorio
[`backend`](https://git.minsa.gob.pe/interoperabilidad/prj_gestor_colas/backend) (pasos 1 a 7).

### 2. Clonar el repositorio

```bash
git clone https://git.minsa.gob.pe/interoperabilidad/prj_gestor_colas/frontend.git
```

### 3. Configurar la versión de la imagen del servicio

Editar en el archivo `docker-compose.yml` la línea que contiene la versión de la imagen Docker:

- `reposdocker.minsa.gob.pe/gestor-colas-frontend:1.0.0`

### 4. Editar los archivos de configuración

**Archivo:** `docker/mcs-minsa/properties/gestor-colas-frontend.env`
```properties
APP_BASE_PATH  ==> Subdirectorio público (por defecto /gestor-colas). Debe coincidir con el
                   usado al construir la imagen y con el del backend.
```

### 5. Levantar el contenedor del proyecto

Ejecutar dentro de la carpeta `docker`:

```bash
docker-compose up -d
```

### 6. Verificar que el contenedor se encuentre activo

```bash
docker ps
```

Verificación funcional:
- `GET http://<host>:15012/gestor-colas/` → `200` (aplicación React).
- `GET http://<host>:15012/gestor-colas/admin/` → `302` (proxy hacia el backend).

---

## Pasos para desplegar una nueva versión del proyecto

1. Actualizar la versión de la imagen en `docker-compose.yml` (ver paso 3).
2. Desplegar los componentes con el siguiente comando, dentro de la carpeta `docker`:

```bash
docker-compose pull
docker-compose up -d
```

3. Verificar que el contenedor esté activo (ver paso 6).

---

## Desarrollo local

```bash
cd frontend
npm install
npm run dev
```

El servidor de Vite redirige `/api`, `/ws`, `/admin`, `/static` y `/media` al backend local en
`http://127.0.0.1:8000`.
