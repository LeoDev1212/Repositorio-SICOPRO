# Demo pública temporal de SICOPRO

Esta guía prepara una instancia académica ficticia para que un profesor pueda
revisarla durante unos días. No es una guía para producción ni para datos reales.
La demo se puede modificar y debe eliminarse al terminar la revisión.

## Arquitectura sugerida

| Servicio | Uso | Plan gratuito y límites relevantes |
|---|---|---|
| Vercel | Frontend Next.js | Hobby para proyecto personal; la aplicación llama a Django mediante un proxy del mismo origen para conservar las cookies de sesión. |
| Render | Backend Django en Docker | Puede suspenderse tras 15 minutos sin tráfico; el primer acceso posterior puede tardar alrededor de un minuto. Su sistema de archivos gratuito es temporal. |
| Neon | PostgreSQL | La capa gratuita se pausa por inactividad y tiene límites de uso y almacenamiento. |
| Cloudflare R2 | Documentos y fotografías | Cuota mensual gratuita para almacenamiento Standard; los objetos se conservan fuera del disco temporal del backend. Mantén el bucket privado. |

Los planes y límites pueden cambiar. Revisa las páginas oficiales antes de crear
los recursos:

- [Render Free](https://render.com/docs/free)
- [Neon pricing](https://neon.com/pricing)
- [Vercel pricing](https://vercel.com/pricing)
- [Cloudflare R2 pricing](https://developers.cloudflare.com/r2/pricing/)
- [django-storages para Cloudflare R2](https://django-storages.readthedocs.io/en/latest/backends/s3_compatible/cloudflare-r2.html)

## Antes de publicar

1. Crea una copia o rama separada para la demo. No uses una base de datos real.
2. No subas `backend/.env`, `frontend/.env.local`, credenciales de proveedores,
   archivos de `media/` ni llaves al repositorio.
3. Crea un proyecto Neon, una base de datos PostgreSQL y un bucket R2 privado.
4. Crea una llave R2 limitada a ese bucket, con permisos necesarios para listar,
   leer, escribir y borrar objetos. Guarda la llave solo en las variables
   protegidas del servicio Render.
5. Despliega el backend como servicio Docker desde `backend/` en Render. Usa el
   `Dockerfile` existente y configura `/api/auth/csrf/` como health check.
6. Despliega el frontend desde `frontend/` en Vercel con el preset Next.js.
7. Espera a que existan las URLs generadas por Render y Vercel; después configura
   los orígenes permitidos en el backend.

## Variables de entorno del backend

Configúralas en Render, no en archivos versionados:

| Variable | Valor |
|---|---|
| `DEBUG` | `False` |
| `DEMO_MODE` | `True` |
| `SEED_DEMO_DATA` | `True` |
| `SECRET_KEY` | Secreto aleatorio nuevo, largo y exclusivo para esta demo. |
| `DEFAULT_USER_PASSWORD` | Contraseña fuerte y exclusiva para esta demo; se usa al crear las cuentas ficticias. |
| `ALLOWED_HOSTS` | Host asignado por Render, sin `https://` ni ruta. |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` | Valores de conexión de Neon. No publiques la cadena de conexión. |
| `DB_SSLMODE` | `require` |
| `CORS_ALLOWED_ORIGINS` | Origen de Vercel, por ejemplo `https://tu-proyecto.vercel.app`. |
| `CSRF_TRUSTED_ORIGINS` | El mismo origen HTTPS de Vercel. |
| `R2_BUCKET_NAME` | Nombre del bucket privado. |
| `R2_ENDPOINT_URL` | Endpoint S3 de la cuenta R2, con `https://`. |
| `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | Credenciales de la llave limitada del bucket. |

`DEMO_MODE=True` junto con `SEED_DEMO_DATA=True` hace que el contenedor ejecute
el sembrado ficticio e idempotente al arrancar. La operación crea registros que
faltan y no sustituye ni borra registros existentes. Usa una base vacía dedicada
a esta revisión.

## Variables de entorno del frontend

En Vercel, configura:

| Variable | Valor |
|---|---|
| `NEXT_PUBLIC_API_URL` | `/api` |
| `API_PROXY_URL` | URL base HTTPS del servicio Render, sin `/api` al final. |

El proxy de Next.js envía `/api/...` a Django. Así, el navegador usa el mismo
origen para frontend y API, lo cual evita depender de cookies de autenticación
de terceros entre los dominios `vercel.app` y `onrender.com`.

## Cuentas para recorrer los roles

El sembrado crea cuentas ficticias para Dependencia, Residente, Superintendente,
Supervisión y Finanzas; también crea un segundo equipo de prueba. Inicia sesión
con el correo correspondiente al rol que quieras revisar. Las cuentas comparten
el valor privado de `DEFAULT_USER_PASSWORD` que configuraste en Render. Entrega
la contraseña al profesor por un canal privado, no en el repositorio ni en este
documento.

Las cuentas tienen los permisos normales de su rol y pueden modificar algunos
datos. Por eso:

- comparte el acceso solo con quien revisará el proyecto;
- avisa que la información es ficticia y que los cambios pueden ser visibles
  para las otras cuentas;
- no reutilices una contraseña personal;
- al acabar la revisión, elimina la aplicación, la base Neon y el bucket R2, o
  cambia las credenciales y borra los datos de demostración.

## Problemas comunes

- **El navegador no conecta con la API:** verifica `NEXT_PUBLIC_API_URL=/api`,
  `API_PROXY_URL`, y vuelve a desplegar Vercel después de cambiar variables.
- **Error CSRF al iniciar sesión:** revisa que `CSRF_TRUSTED_ORIGINS` incluya el
  origen HTTPS exacto de Vercel, sin barra final.
- **Error de host Django:** revisa `ALLOWED_HOSTS` con el dominio exacto de
  Render, sin protocolo.
- **La primera carga tarda:** el servicio gratuito de Render puede estar
  despertando después de inactividad.
- **No aparecen documentos o fotos:** revisa las cuatro variables `R2_*` y que
  la llave tenga permisos sobre el bucket correcto.
- **Se pierde una sesión en el teléfono:** abre la URL del frontend Vercel; no
  uses directamente el host de Render para navegar la aplicación.
