# Face Recognition Web

Frontend en React para verificacion facial y analisis basico usando DeepFace.

## Ejecutar localmente

### Requisitos
- Docker
- Docker Compose

### Pasos
1. Copia `.env.example` como `.env`.
2. Edita `.env` y agrega tus usuarios `REACT_APP_USER_*` con imagenes en base64.
3. Levanta los servicios con:

```sh
docker compose up --build
```

### URLs locales
- Frontend: `http://localhost:3000`
- Backend: `http://localhost:5005`

## Como funciona

- El frontend abre la camara del navegador.
- `Verify` toma una captura y la compara contra las imagenes configuradas en `.env`.
- `Analyze` envia la captura al backend para obtener edad, genero, emocion y raza dominante.
- El frontend usa `REACT_APP_SERVICE_ENDPOINT` para conectarse al backend.

## Cloud Run

Despliega 2 servicios separados desde este mismo repositorio.

### Frontend
- Usa `Dockerfile`.
- Sirve la aplicacion web.
- Lee configuracion por variables de entorno en runtime.

Variables principales:
- `REACT_APP_SERVICE_ENDPOINT`
- `REACT_APP_FACE_RECOGNITION_MODEL`
- `REACT_APP_DETECTOR_BACKEND`
- `REACT_APP_DISTANCE_METRIC`
- `REACT_APP_ANTI_SPOOFING`
- `REACT_APP_USER_*`

### Backend
- Usa `Dockerfile.deepface`.
- Expone la API de DeepFace.

## Flujo en produccion

- El usuario entra al frontend en Cloud Run.
- El frontend captura la imagen desde la webcam.
- El frontend envia la imagen al backend DeepFace en Cloud Run.
- El backend responde con verificacion o analisis.
