# face-api-server

Servidor de reconocimiento facial local con **Node.js**, **@vladmandic/face-api** (TFJS-Node), **SQLite** y endpoints estilo "rekognition".
- Detección y embeddings locales (sin cloud).
- Registro por `userId` (ExternalImageId análogo).
- Comparación por `externalUserId` contra lo registrado.

## Requisitos
- Node.js 18+
- Dependencias nativas de `canvas` (Ubuntu: `sudo apt install build-essential libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev`; macOS: `brew install pkg-config cairo pango libpng jpeg giflib librsvg`)
- Conexión para descargar modelos (o copiar modelos manualmente a `./models`).

## Instalación
```bash
npm i
cp .env.example .env
# (opcional) ajustar variables .env
npm run download-models  # descarga modelos en ./models
npm run init-db          # crea tabla SQLite
npm run start
# servidor: http://localhost:8080
```

## Endpoints

### 1) Registro
`POST /api/rekognition/face/register`

- **Campos**:
  - `userId` (string; obligatorio)
  - Imagen como **multipart** campo `photo` (recomendado) o `imageBase64` (dataURL/base64 puro).

- **Respuesta**:
```json
{
  "ok": true,
  "msg": "Face registered",
  "faceId": "f_xxx...",
  "userId": "123",
  "distance": null,
  "descriptorLength": 128
}
```

### 2) Comparación
`POST /api/rekognition/face/compare`

- **Campos**:
  - `externalUserId` (string; obligatorio)
  - Imagen `photo` o `imageBase64`.
  - (opcional) `threshold` (float; default 0.6).

- **Respuesta**:
```json
{
  "ok": true,
  "msg": "Match" | "No match",
  "matched": true,
  "distance": 0.42,
  "threshold": 0.6,
  "faceId": "f_xxx...",
  "userId": "123"
}
```

## Modelo de datos
Tabla `faces`:
- `face_id` (PK) — id interno nanoid
- `user_id` — tu externalUserId
- `descriptor` — BLOB Float32Array[128]
- `created_at`

## Notas
- face-api.js usa un **descriptor de 128** dimensiones (similar al paper FaceNet). La métrica típica es **distancia euclídea**; umbral recomendado entre **0.5 y 0.7** (ajustar a tu set real).
- Si registras múltiples rostros por usuario, el compare tomará el **mínimo** de las distancias.
- Este servidor **no almacena imágenes**, solo embeddings (descriptores). Si necesitas mantener la imagen original, añade un campo y guárdala en disco/objeto.
