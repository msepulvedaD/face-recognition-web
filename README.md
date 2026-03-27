# Face Recognition Web

Kiosco web en React para reconocimiento facial.

## Ejecutar localmente

### Requisitos
- Docker
- Docker Compose

### Pasos
1. Copia `.env.example` como `.env`.
2. Configura `REACT_APP_SERVICE_ENDPOINT` y tus usuarios `REACT_APP_USER_*` con imágenes en base64.
3. Levanta los servicios:

```sh
docker compose up --build
```

### URLs locales
- Frontend: `http://localhost:3000`
- Backend: `http://localhost:5005`

## Funcionalidad

- Abre la cámara del navegador y muestra la captura en un layout tipo kiosco.
- `Verificar` compara la captura contra los registros configurados en `REACT_APP_USER_*`.
- `Analizar` envía la captura al backend para obtener edad, género, emoción y origen aparente.
- La interfaz muestra estado de carga mientras el backend responde.
- La configuración se lee desde variables de entorno y también desde `public/runtime-config.js`.

## Variables principales

- `REACT_APP_SERVICE_ENDPOINT`
- `REACT_APP_FACE_RECOGNITION_MODEL`
- `REACT_APP_DETECTOR_BACKEND`
- `REACT_APP_DISTANCE_METRIC`
- `REACT_APP_ANTI_SPOOFING`
- `REACT_APP_USER_*`

## Despliegue

Este repositorio despliega dos servicios separados en Cloud Run:

- Frontend: usa `Dockerfile` y sirve la aplicación web.
- Backend: usa `Dockerfile.deepface` y expone la API de DeepFace.
