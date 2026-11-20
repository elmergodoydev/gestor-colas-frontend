# Frontend del Gestor de Colas de Consultorios

Aplicación web (React + Vite) para la administración de IPRESS, consultorios y monitores, la
pantalla del consultorio y el monitor de TV de llamados. En producción la sirve Nginx, que además
redirige `/api`, `/ws` (WebSockets) y `/admin` al backend.

## Componentes del Gestor de Colas

El sistema se compone de tres repositorios, cada uno con su propio `docker/docker-compose.yml`:

| Orden | Repositorio | Contenedores | Puerto | Depende de |
| :-: | :-- | :-- | :-: | :-- |
| 1 | [backend](https://git.minsa.gob.pe/interoperabilidad/prj_gestor_colas/backend) | `gestorcolasbackend`, `gestorcolaspipertts` | 15011 | PostgreSQL, Redis |
| 2 | **[frontend](https://git.minsa.gob.pe/interoperabilidad/prj_gestor_colas/frontend)** (este) | `gestorcolasfrontend` | 15012 | backend |
| — | [mcs-servicios-gestor-colas](https://git.minsa.gob.pe/interoperabilidad/prj_gestor_colas/mcs-servicios-gestor-colas) | `mcsserviciosgestorcolas` | 15013 | PostgreSQL SIHCE (independiente) |

**El backend debe estar desplegado antes que el frontend.**

## Rutas de la aplicación

Con `APP_BASE_PATH=/front`, en `https://dgestorcolas.minsa.gob.pe` (o `http://<host>:15012`).
Las pantallas de administración exigen sesión del login de SIHCE (`MinsaSessionGuard`), que solo
funciona entrando por un dominio `*.minsa.gob.pe`:

| Ruta | Uso |
| :-- | :-- |
| `/front/ipress` | Administración de IPRESS (inicio; `/` redirige aquí). Requiere login SIHCE. |
| `/front/ipress/{id}/consultorios` | Consultorios de la IPRESS: sincronización y códigos de activación. |
| `/front/ipress/{id}/monitores` | Monitores de TV: consultorios asignados y códigos de activación. |
| `/front/videos` | Biblioteca de videos de los monitores. |
| `/front/consultorio` | Pantalla de la PC del consultorio (se activa con código). |
| `/front/pantalla` | Monitor de TV de la sala de espera (se activa con código). |
| `/backend/admin/` | Admin de Django (proxy al backend). |
| `/backend/auth/` | Inicio de sesión con el login central de SIHCE. |

## Estructura del repositorio

| Ruta | Contenido |
| :-- | :-- |
| `frontend/` | Código fuente React/Vite y `nginx.conf`. |
| `docker/` | Artefactos de despliegue (ver abajo). |
| `docs/` | Documentación (EETT, manuales). |

---

# Despliegue del contenedor — gestor-colas-frontend

## ⚠️ Antes de empezar: servidor compartido

En los servidores donde todos los servicios tienen su compose en una carpeta llamada `docker/`,
docker-compose los agrupa en **un mismo proyecto** (`docker`). Por eso:

- **Nunca** usar `docker-compose up --remove-orphans` ni `docker-compose down`: eliminarían los
  contenedores de **todos** los demás sistemas del servidor.
- Para detener o quitar solo este servicio: `docker-compose stop gestorcolasfrontend` /
  `docker-compose rm -sf gestorcolasfrontend`.
- No agregar `cpuset` al compose: la CPU debe repartirse dinámicamente (límite con `cpus`).

## Resumen rápido

```bash
# Requisito: backend desplegado (crea la red red_gestor_colas y los volúmenes gestor_colas_*)
# Copiar la carpeta docker/ a ~/gestor-colas-frontend/docker
cd ~/gestor-colas-frontend/docker
docker-compose pull
docker-compose up -d
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:15012/front/   # 200
```

## Ambiente de desarrollo (referencia)

| Dato | Valor |
| :-- | :-- |
| Servidor | `10.10.3.133` |
| Carpeta de despliegue | `~/gestor-colas-frontend/docker` |
| URL de la aplicación | `https://dgestorcolas.minsa.gob.pe/front/` (o `http://10.10.3.133:15012/front/`) |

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
  --build-arg APP_BASE_PATH=/front \
  -t reposdocker.minsa.gob.pe/gestor-colas-frontend:1.0.2 frontend
docker push reposdocker.minsa.gob.pe/gestor-colas-frontend:1.0.2
```

> La imagen queda compilada para el subdirectorio indicado en `APP_BASE_PATH`. Si un ambiente
> publica la aplicación en otra ruta, se debe construir una imagen con ese valor.

---

## Pasos para el despliegue del contenedor

### 1. Desplegar primero el backend

El frontend depende del contenedor `gestorcolasbackend`, de la red `red_gestor_colas` y de los
volúmenes `gestor_colas_static` y `gestor_colas_media`. Seguir antes el README del repositorio
[`backend`](https://git.minsa.gob.pe/interoperabilidad/prj_gestor_colas/backend) (pasos 1 a 7).

Comprobar: `docker ps --filter name=gestorcolasbackend` debe mostrarlo `Up`.

### 2. Obtener los archivos de despliegue

En el servidor solo se necesita la carpeta `docker/`:

```bash
git clone https://git.minsa.gob.pe/interoperabilidad/prj_gestor_colas/frontend.git gestor-colas-frontend
```

O copiar solo la carpeta `docker/` a `~/gestor-colas-frontend/docker` en el servidor.

### 3. Configurar la versión de la imagen del servicio

Editar en el archivo `docker-compose.yml` la línea que contiene la versión de la imagen Docker:

- `reposdocker.minsa.gob.pe/gestor-colas-frontend:1.0.2`

### 4. Editar los archivos de configuración

**Archivo:** `docker/mcs-minsa/properties/gestor-colas-frontend.env`
```properties
APP_BASE_PATH  ==> Subdirectorio público (por defecto /front). Debe coincidir con el
                   usado al construir la imagen y con el del backend.
```

### 5. Levantar el contenedor del proyecto

Ejecutar dentro de la carpeta `docker`:

```bash
docker-compose pull
docker-compose up -d
```

### 6. Verificar que el contenedor se encuentre activo

```bash
docker ps --filter name=gestorcolasfrontend
```

Verificación funcional:

| Petición | Respuesta esperada |
| :-- | :-- |
| `GET http://<host>:15012/front/` | `200` (aplicación React) |
| `GET http://<host>:15012/backend/admin/` | `302` (proxy hacia el backend) |
| `GET http://<host>:15012/backend/static/admin/css/base.css` | `200` (volumen de estáticos) |

---

## Pasos para desplegar una nueva versión del proyecto

1. Construir y publicar la imagen con la nueva versión (ver "Construcción y publicación").
2. Actualizar la versión de la imagen en `docker-compose.yml` (ver paso 3).
3. Desplegar dentro de la carpeta `docker`:

```bash
docker-compose pull
docker-compose up -d
```

4. Verificar que el contenedor esté activo (ver paso 6).

---

## Problemas frecuentes

| Síntoma | Causa probable | Solución |
| :-- | :-- | :-- |
| `gestorcolasfrontend` se reinicia y el log dice `host not found in upstream "gestorcolasbackend"` | El backend no está levantado o no está en la red `red_gestor_colas` | Levantar primero el backend y luego `docker-compose up -d` aquí. |
| `network red_gestor_colas declared as external, but could not be found` | No se crearon la red/volúmenes | Ver paso 3 del README del backend. |
| `502 Bad Gateway` en `/api` | Backend caído o reiniciándose | `docker logs gestorcolasbackend`. |
| Página en blanco o recursos `404` | `APP_BASE_PATH` distinto al de la imagen | Usar el mismo valor en el `.env` y en `--build-arg`. |
| Estilos del admin de Django `404` | El backend aún no ejecutó `collectstatic` | Esperar el arranque del backend (`static files copied` en su log). |

---

## Desarrollo local

```bash
cd frontend
npm install
npm run dev
```

El servidor de Vite redirige `/api`, `/ws`, `/admin`, `/static` y `/media` al backend local en
`http://127.0.0.1:8000`.
