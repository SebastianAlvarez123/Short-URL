# Short URL (basico)

API basica para acortar URLs con registro y verificacion de usuarios.

## Stack
- Express.js
- MongoDB + Mongoose
- bcrypt (encriptado de contrasenas)
- nanoid (generacion de short ids)

## Setup

```bash
npm install
cp .env.example .env
# Edita .env con tu MONGODB_URI si es necesario
npm run dev
```

## Estructura

```
src/
  index.js              # entry point
  app.js                # express app
  config/db.js          # conexion mongoose
  models/               # User, Url
  controllers/          # auth, url
  routes/               # auth.routes, url.routes
  utils/shortid.js      # generador de hash con verificacion
```

## Endpoints

### 1. Registro de usuario
`POST /auth/register`
```json
{ "email": "test@mail.com", "password": "secret" }
```
Respuesta `201`:
```json
{
  "id": "...",
  "email": "test@mail.com",
  "isVerified": false,
  "verificationCode": "123456"
}
```
> El `verificationCode` se devuelve solo para que puedas probar. En produccion se enviaria por correo.

### 2. Iniciar sesion
`POST /auth/login`
```json
{ "email": "test@mail.com", "password": "secret" }
```
Respuesta `200`: `{ "valid": true, "email": "..." }`
- `401` si credenciales malas
- `403` si el usuario no esta verificado

### 3. Verificacion de usuario
`POST /auth/verify`
```json
{ "email": "test@mail.com", "code": "123456" }
```

### 4. Registro de URL
`POST /urls`
```json
{ "email": "test@mail.com", "originalUrl": "https://example.com/algo/muy/largo" }
```
Respuesta `201`:
```json
{
  "id": "...",
  "originalUrl": "...",
  "shortUrl": "http://localhost:3000/url/aB3xK9mP",
  "isActive": true
}
```

### 5. Consulta de URL (redireccion)
`GET /url/:shortUrl`
- `302` redireccion al `originalUrl`
- `404` si no existe
- `410` si esta desactivada

### 6. Desactivar URL
`PATCH /urls/:id/deactivate`

### 7. Activar URL
`PATCH /urls/:id/activate`

## Notas sobre las decisiones

### Evitar hash collision
Pasa en dos lugares:

1. **Al registrar** (`utils/shortid.js`): se genera con `nanoid(8)` y se hace `Url.exists({ shortUrl })` antes de regresarlo. Se reintenta hasta 5 veces.
2. **A nivel DB**: el campo `shortUrl` tiene `unique: true`. Si dos requests concurrentes (race condition) generaran el mismo id, el segundo `Url.create` revienta con error `11000`, que el controller atrapa y responde `409`.
3. **Al consultar** (`GET /url/:shortUrl`): se consulta por indice unico, por lo que devuelve a lo mas un documento. No hay forma de que coincidan dos URLs distintas con el mismo short id.

### Contrasena encriptada
`bcrypt.hash(password, 10)` antes de guardar. En login se usa `bcrypt.compare`.

### Sin sesion / sin JWT
Tal como pide el enunciado, se ignoran los sistemas de seguridad para sesiones y acceso a la API.
