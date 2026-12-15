# Guía de estudio del proyecto SICOPRO

Esta guía explica cómo está organizado el repositorio y cómo trabajan juntas sus partes. Está escrita para estudiar el código y defender el diseño del proyecto. No sustituye a la implementación: cuando una regla académica simplifica algo, se indica la diferencia.

> **Privacidad:** no compartas el ZIP ni el código fuente del proyecto con servicios externos sin autorización. Tampoco compartas archivos `.env`, `.env.local`, contraseñas, llaves, dumps de base de datos ni archivos de `media/`. Esta guía es para estudiar localmente; para pedir ayuda externa, utiliza únicamente información general no confidencial y aprobada.

## 1. ¿Qué es SICOPRO?

SICOPRO es un sistema académico para administrar información del ciclo de vida de contratos de obra pública. Permite mantener los contratos y responsables, documentación contractual, programa de obra, estimaciones, bitácora, convenios modificatorios, seguimiento, cierre y rescisión, notificaciones y auditoría.

El proyecto está dividido en:

1. **Frontend:** Next.js, React y TypeScript. Presenta las páginas y captura las acciones de los usuarios.
2. **Backend:** Django y Django REST Framework (DRF). Expone la API, autentica, aplica permisos, valida reglas y ejecuta los flujos.
3. **Base de datos:** PostgreSQL. Conserva los registros relacionales.
4. **Archivos:** directorios bajo `backend/media/` durante este entorno. Se guardan documentos y evidencias; sus metadatos también están en la base.
5. **Docker Compose:** conecta los servicios de frontend, backend y PostgreSQL durante desarrollo.

Es un prototipo académico, no una plataforma desplegada para operación real. Por ejemplo, las firmas son registros de usuarios de la aplicación, no firmas electrónicas FIEL.

## 2. Mapa general del repositorio

```text
SICOPRO/
├── README.md
├── docker-compose.yml
├── docs/
│   ├── academia/          # Guía de estudio e historias de usuario
│   ├── planeacion/        # Planes por módulo
│   ├── operacion/         # Prueba de integración y despliegue
│   └── referencia/        # Manual de dominio
├── backend/
│   ├── config/
│   ├── users/
│   ├── contracts/
│   ├── documentos/
│   ├── estimaciones/
│   ├── bitacora/
│   ├── cierre/
│   ├── notificaciones/
│   └── auditoria/
└── frontend/
    ├── app/
    ├── components/
    ├── hooks/
    ├── lib/
    └── public/
```

### Archivos raíz

| Ruta | Para qué sirve |
|---|---|
| `README.md` | Presenta el proyecto, actores, arranque, arquitectura de autenticación, módulos y precauciones. Es la primera lectura recomendada. |
| `docker-compose.yml` | Define los servicios `db`, `backend` y `frontend`, sus redes/puertos, dependencias, montajes y volúmenes persistentes de desarrollo. |

### `docs/`

Documentación de diseño, reglas de negocio, decisiones y pruebas, agrupada por propósito:

| Carpeta | Contenido |
|---|---|
| `docs/academia/` | Esta guía y [`historias-usuario-criterios-y-modelado.md`](./historias-usuario-criterios-y-modelado.md), con historias, criterios, matriz, diccionario y diagramas. |
| `docs/planeacion/` | Planes por módulo: contratos, estimaciones, bitácora, cierre, notificaciones, auditoría, seguimiento y brechas de historias. |
| `docs/operacion/` | [`prueba-integracion.md`](../operacion/prueba-integracion.md), evidencia histórica que debe leerse considerando su fecha, y [`despliegue-demo-publica.md`](../operacion/despliegue-demo-publica.md). |
| `docs/referencia/` | [`manual_lopsrm.md`](../referencia/manual_lopsrm.md), apuntes de dominio y referencia de la ley/reglamento usados por el equipo. |

## 3. Backend, explicado desde Django

### 3.1 `backend/config/`

Es el proyecto Django que configura y conecta las aplicaciones:

- `settings.py`: aplicaciones instaladas, middleware, PostgreSQL, idioma/zona horaria, archivos, JWT, cookies, CSRF, CORS y variables de entorno. `AUTH_USER_MODEL` selecciona el modelo de usuario propio.
- `urls.py`: rutas raíz. Enruta `/api/auth/`, `/api/actores/`, contratos, documentos, estimaciones, bitácora, notificaciones, cierre y auditoría a sus aplicaciones.
- `asgi.py` y `wsgi.py`: puntos de entrada para servidores ASGI/WSGI; en desarrollo, el contenedor arranca el servidor Django desde `entrypoint.sh`.
- `__init__.py`: marca el paquete Python.

**Middleware** es código que envuelve las peticiones HTTP. Django ejecuta varios para seguridad, sesiones y autenticación. `auditoria.middleware.AuditoriaMiddleware` agrega el registro de mutaciones API autenticadas.

### 3.2 ¿Para qué sirve cada aplicación backend?

Una app Django agrupa una parte del dominio. En general sus archivos siguen este patrón:

- `models.py`: entidades/tablas y relaciones.
- `serializers.py`: transforma modelos y JSON; valida entradas/salidas.
- `views.py`: endpoints y lógica de las operaciones.
- `urls.py`: asigna rutas a ViewSets.
- `admin.py`: registra modelos en el administrador Django.
- `apps.py`: configuración de la aplicación.
- `migrations/`: historial versionado de cambios del esquema.
- `tests.py`: pruebas automatizadas (solo donde está presente).
- `__init__.py`: marca el directorio como paquete Python.

| Aplicación | Responsabilidad | Principales datos |
|---|---|---|
| `users/` | Usuarios, roles, actores de negocio, login y autorización. | `User`, `Persona`, `Contratista`, `EmpresaSupervision`. |
| `contracts/` | Contratos, estado contractual, documentación resumida y seguimiento derivado. | `Contract`. |
| `documentos/` | Catálogo de conceptos, programa por mes, documentos, garantías, anticipo y convenios. | `ConceptoCatalogo`, `ProgramaConceptoMes`, `ContractDocument`, `Garantia`, `Anticipo`, `ConvenioModificatorio` y sus líneas. |
| `estimaciones/` | Captura y revisión de avance, generador de cantidades, evidencia, firmas, deducciones y pago. | `Estimacion`, `EstimacionConcepto`, `GeneradorElemento`, `EvidenciaFotografica`, `Firma`, `EstimacionEvento`. |
| `bitacora/` | Libro cronológico por contrato, notas inmutables y cierre. | `Bitacora`, `NotaBitacora`. |
| `cierre/` | Suspensiones y procesos de terminación/rescisión/finiquito. | `Suspension`, `Cierre`, `CierreEvento`. |
| `notificaciones/` | Alertas dentro de la plataforma, con consulta privada por usuario. | `Notificacion` y `services.py` para generarlas. |
| `auditoria/` | Metadatos de mutaciones HTTP y vista de solo lectura para Dependencia. | `AuditoriaEvento`, `middleware.py`. |

#### Carpetas adicionales de `users/`

- `management/commands/seed_users.py`: comando de Django para crear usuarios de demostración si se habilita expresamente la variable del entorno.
- `management/commands/seed_demo_data.py`: agrega un escenario de obra ficticio, con contrato activo, documentación de prueba, catálogo, bitácora y estimaciones; exige `SEED_DEMO_DATA=true` y no reemplaza registros existentes.
- `authentication.py`: lee JWT desde cookie y verifica CSRF.
- `permissions.py`: permisos basados en rol y filtrado por asignación de contrato.
- `utils.py`: utilidades de dominio relacionadas con usuarios/actores.
- `actor_urls.py`: rutas para contratistas, empresas supervisoras y personas.
- `tests.py`: pruebas de autenticación y CSRF.

### 3.3 Modelos y relaciones principales

#### Usuario, persona y contrato

- `User` hereda de `AbstractUser`, usa correo electrónico como identificador de login y tiene uno de cinco roles: Dependencia, Residente, Superintendente, Supervisión o Finanzas.
- `Persona` representa a una persona que participa en contratos. Puede enlazarse a un usuario y a una empresa contratista o de supervisión según su función.
- `Contract` enlaza contratista, residente y, opcionalmente, supervisor, superintendente y empresa de supervisión. Incluye número único, monto, objeto, plazo, fechas, ubicación y estado.
- El número de contrato es único. El serializer valida monto mayor a 10,000, plazo mínimo de 30 días y reglas sobre fecha retroactiva/contratista inhabilitado.
- Algunos valores como monto/plazo vigentes son propiedades calculadas que incorporan convenios aprobados y suspensiones; no son necesariamente columnas adicionales.

#### Catálogo, programa y estimaciones

El vínculo fundamental explicado por el código es:

```text
Contract 1 ─── * ConceptoCatalogo
Contract 1 ─── * Estimacion
Estimacion 1 ─── * EstimacionConcepto * ─── 1 ConceptoCatalogo
```

`EstimacionConcepto` es la entidad asociativa entre una estimación y un concepto de catálogo. Cada línea guarda datos específicos de esa estimación: cantidad ejecutada, cantidad acumulada anterior, precio unitario como snapshot e importe. Tiene una FK a `Estimacion` (`related_name="conceptos"`) y otra a `ConceptoCatalogo` (`related_name="estimacion_conceptos"`). El mismo concepto no puede repetirse en la misma estimación.

No es una lista Python guardada dentro de `Estimacion`: es una relación relacional consultable como `estimacion.conceptos`. Esa relación permite que una misma partida de catálogo aparezca en distintas estimaciones de un contrato, con las cantidades correspondientes a cada periodo.

- `ConceptoCatalogo` define clave, descripción, unidad, cantidad autorizada y precio.
- `ProgramaConceptoMes` conserva la cantidad planificada de un concepto en cada mes.
- `GeneradorElemento` permite calcular mediciones, por ejemplo cantidad × largo × ancho × alto; sus partidas recalculan cantidad ejecutada.
- `EvidenciaFotografica` apunta a una línea de estimación, no solamente al contrato.
- `Firma` y `EstimacionEvento` son registros del flujo de autorización e historial.
- El importe neto deriva del bruto menos las deducciones configuradas y no baja de cero.

#### Documentos y convenios

- `ContractDocument` representa un archivo por contrato y bloque documental; registra formato, tamaño, SHA-256, estado y posible versión anterior.
- Los seis bloques considerados para activar un contrato son catálogo, programa, garantías, amortización, jurídico y contrato.
- El repositorio de Documentos permite filtrar archivos por contrato, bloque, estado y nombre. Dependencia y Residente pueden cargar/sustituir archivos (PDF, JPG/JPEG, PNG, DWG o XML, máximo 50 MB); otros roles consultan según su asignación. Cada sustitución conserva la versión anterior.
- El sistema exige al menos un documento vigente por bloque para activar el contrato; el nombre exacto de los documentos legales correspondientes a cada categoría lo define la institución.
- `Garantia` registra fianza, monto, cobertura y vigencia.
- `Anticipo` representa el anticipo y su saldo/amortización.
- `ConvenioModificatorio` conserva el tipo, justificación, delta de monto/plazo, archivo y estado. `ConvenioModificatorioConcepto` detalla ajustes de cantidad por concepto.
- Un convenio cambia montos/plazos vigentes al aprobarse, no por el simple hecho de existir como borrador.

#### Bitácora, cierre y trazabilidad

- Cada contrato puede tener una `Bitacora` (relación uno a uno); sus `NotaBitacora` se numeran y son inmutables desde la API.
- La bitácora tiene clasificaciones como apertura, avance, modificación, incidencia, calidad, seguridad, comunicación y cierre.
- `Suspension` registra causa y fechas. `Cierre` representa terminación por cumplimiento, terminación anticipada, rescisión administrativa o judicial.
- `CierreEvento` guarda hitos; no reemplaza la bitácora ni la auditoría técnica.
- `Notificacion` pertenece a un destinatario concreto. El backend genera notificaciones en puntos de los flujos.
- `AuditoriaEvento` registra metadatos HTTP (actor, acción, método, módulo/recurso, ruta, código, IP y fecha) sin guardar payload de entrada/salida.

### 3.4 API: cómo ubicar endpoints

`config/urls.py` define los prefijos; el router de cada app genera rutas CRUD estándar (lista, detalle, crear, editar y borrar solo cuando los permisos/métodos lo permiten). Las acciones con `@action` agregan operaciones de negocio.

| Prefijo | Qué contiene | Ejemplos de acciones |
|---|---|---|
| `/api/auth/` | Login, salida, refresco, CSRF y usuario actual. | `csrf/`, `login/`, `refresh/`, `logout/`, `me/`. |
| `/api/actores/` | Directorio de personas y empresas. | `contratistas/`, `empresas-supervision/`, `personas/`. |
| `/api/contratos/` | Registro y consulta de contratos. | `activar/`, `documentacion/`, `seguimiento/`. |
| `/api/documentos/` | Datos del contrato relacionados a documentación/programa/convenios. | `conceptos/bulk_upload/`, `programa/upsert_matriz/`, `archivos/{id}/sustituir/`, `convenios/{id}/aprobar/`, `rechazar/`. |
| `/api/estimaciones/` | Estimaciones, líneas, mediciones y fotos. | `presentar/`, `aprobar_residente/`, `rechazar_residente/`, `firmar/`, `deducciones/`, `pago/`, `eventos/`. |
| `/api/bitacora/` | Bitácoras y notas. | `cerrar/`; las notas se consultan/crean bajo `notas/`. |
| `/api/cierre/` | Suspensiones y cierres. | resolver suspensión, marcar indeterminada, notificar inicio, alegatos, resolver rescisión, actas, liquidación, finiquitar. |
| `/api/notificaciones/` | Notificaciones propias. | `marcar_todas_leidas/`. |
| `/api/auditoria/` | Consulta de auditoría, solo lectura. | Lista filtrada de eventos. |

Para obtener el método HTTP y los datos exactos que acepta una operación hay que leer el ViewSet y su serializer, no inferirlo solo del nombre de la URL.

### 3.5 Seguridad y permisos

1. `CookieJWTAuthentication` obtiene la cookie httpOnly de acceso, valida el JWT y exige CSRF en las peticiones autenticadas.
2. El frontend no necesita leer el JWT. Sí lee la cookie CSRF no-httpOnly y manda el valor en `X-CSRFToken` para mutaciones.
3. `RoleScopedPermission` aplica un mapa explícito de acción a roles. Las acciones no declaradas se rechazan (default-deny).
4. `AssignmentScopedQuerySetMixin` filtra los datos por la Persona asignada al contrato. La Dependencia y en ciertos módulos Finanzas pueden tener acceso no restringido; los demás consultan su asignación.
5. La autorización del menú del frontend es UX; la protección efectiva de datos está en backend, no debe depender únicamente de ocultar botones.
6. El middleware de auditoría registra mutaciones autenticadas de `/api/`, incluidas respuestas fallidas cubiertas por el middleware.

### 3.6 Validación y errores

- Los serializers validan JSON y campos; `ValidationError` de DRF suele producir HTTP `400` con detalles legibles por campo.
- Un permiso insuficiente produce `403`; ausencia de autenticación, normalmente `401`; un objeto no disponible en el queryset puede responder `404`.
- Una excepción inesperada puede generar `500`; no debe describirse como error de usuario esperado.
- El frontend envuelve las respuestas fallidas en `ApiError(status, body)` y las pantallas pueden presentar el detalle o un mensaje alternativo.
- Si una operación toca varias tablas y necesita atomicidad, las vistas usan transacciones para evitar guardar solo una parte del flujo.

## 4. Frontend, explicado por carpetas

El frontend usa Next.js con App Router, React, TypeScript, Tailwind y componentes UI. Las rutas de `app/` se traducen en URLs; las carpetas entre paréntesis, como `(dashboard)`, organizan layouts pero no forman parte del URL.

### `frontend/app/`

- `layout.tsx`: layout raíz, fuentes, tema, tooltips y notificaciones toast.
- `page.tsx`: redirección de respaldo para la raíz.
- `globals.css`: estilos globales y tema.
- `(auth)/login/page.tsx`: formulario de acceso y mensajes de error.
- `(dashboard)/layout.tsx`: layout compartido con autenticación, barra superior y sidebar.
- `(dashboard)/contratos/`: lista, creación y detalle de contratos.
- `(dashboard)/documentos/`: gestión documental/catálogo/programa/garantías/anticipo relacionada con los contratos.
- `(dashboard)/estimaciones/`: lista y detalle con estado, importes, mediciones, evidencia, decisiones y firmas.
- `(dashboard)/bitacora/`: lista y detalle del registro cronológico y sus notas.
- `(dashboard)/convenios/`: lista y detalle de convenios modificatorios.
- `(dashboard)/seguimiento/`: tablero por contrato con Curva S, resumen financiero y notas de avance/incidencia. Esto es **seguimiento/reportes derivado**, no bitácora ni exportación PDF.
- `(dashboard)/cierre/`: lista y detalle de cierres y suspensiones.
- `(dashboard)/notificaciones/`: bandeja de notificaciones del usuario.
- `(dashboard)/auditoria/`: visor de eventos de auditoría.
- `favicon.ico`: icono de la aplicación.

Los nombres `[id]` son segmentos dinámicos: por ejemplo `[id]/page.tsx` muestra el detalle del recurso con ese identificador.

### `frontend/components/`

- `contratos/`: wizard de alta y selectores de empresa/persona.
- `documentos/`: pestañas para catálogo, programa, documentos, garantías, amortización y convenios.
- `seguimiento/`: componente `curva-s-chart.tsx` para visualizar programado contra real.
- `shell/`: sidebar, topbar, estados vacíos y placeholder `ComingSoon`.
- `providers/`: contexto de autenticación y proveedor de tema.
- `ui/`: componentes reutilizables (botones, tablas, formularios, tarjetas, diálogos, toasts, etc.). Se consumen desde las páginas; no contienen las reglas centrales del negocio.

### Otras carpetas y archivos del frontend

| Ruta | Para qué sirve |
|---|---|
| `hooks/use-mobile.ts` | Hook para adaptar UI a tamaños móviles. |
| `lib/api.ts` | Cliente HTTP `apiFetch`, cookies/CSRF, refresco de sesión y clase `ApiError`. |
| `lib/types.ts` | Interfaces y tipos de datos TypeScript para la API. |
| `lib/nav.ts`, `lib/roles.ts` | Navegación por roles y etiquetas de rol. |
| `lib/*-status.ts`, `lib/notificacion-tipo.ts` | Presentación de estados y tipos como etiquetas/variantes. |
| `lib/format.ts`, `lib/utils.ts` | Formateo de valores y utilidades compartidas. |
| `proxy.ts` | Redirección de rutas según presencia de cookie de sesión; no sustituye permisos backend. |
| `public/` | Recursos estáticos como el logo. |
| `package.json`, `package-lock.json` | Scripts y dependencias fijadas del frontend. |
| `tsconfig.json` | TypeScript estricto, alias `@/*` y archivos incluidos. |
| `eslint.config.mjs` | Reglas ESLint. |
| `next.config.ts`, `postcss.config.mjs`, `components.json` | Configuración de Next, CSS y scaffolding de componentes. |
| `AGENTS.md`, `CLAUDE.md` | Instrucciones de trabajo para asistentes de código; no son configuración de negocio del sistema. |
| `Dockerfile` | Imagen de Node para frontend. |

### Flujo del cliente frontend

1. El `proxy.ts` hace una primera redirección visual si no hay cookie de acceso.
2. `AuthProvider` solicita `/api/auth/me/` para obtener los datos del usuario actual.
3. Una página llama `apiFetch<T>(ruta, opciones)`.
4. `apiFetch` manda credenciales de cookie; en POST/PATCH/PUT/DELETE incluye CSRF; para archivos `FormData` no fija manualmente el boundary multipart.
5. Si la API da `401`, intenta refrescar la sesión una vez; si no se puede, redirige al login. Para otro error construye `ApiError` con status/cuerpo.
6. La pantalla actualiza su estado o presenta el error/toast.

## 5. Flujos que conviene saber explicar

### Alta y activación de contrato

1. Dependencia captura contrato y responsables.
2. Se valida número, monto, plazo, fecha y estado del contratista.
3. Los usuarios cargan documentos/catálogo/programa y configuraciones necesarias.
4. Dependencia solicita activar; el backend comprueba los seis bloques documentales obligatorios.
5. El estado pasa de `registrado` a `activo`, con marca de tiempo.

### Estimación

1. El Superintendente crea una estimación asociada al contrato y mes.
2. Se crean líneas `EstimacionConcepto` vinculadas al concepto de catálogo. Se capturan cantidades y, opcionalmente, se usa generador de mediciones.
3. Se adjunta evidencia fotográfica por concepto reportado.
4. `presentar` verifica que haya cantidad ejecutada positiva, evidencia requerida, bitácora y ventana/FIFO según reglas activas.
5. El Residente aprueba o rechaza con motivo.
6. Después de aprobación, Residente, Superintendente y Supervisión completan las firmas requeridas.
7. Finanzas actualiza el indicador `pagada` cuando el estado es firmado.
8. Eventos/notificaciones/bitácora complementan la trazabilidad del flujo.

### Bitácora frente a seguimiento/reportes

- **Bitácora:** registro cronológico persistido e inmutable; contiene notas firmadas por actor, fecha, clasificación y descripción.
- **Seguimiento:** cálculo GET de solo lectura en `ContractViewSet`; forma Curva S, resumen financiero y conteos usando programa, estimaciones y notas seleccionadas.
- **No implementado:** módulo independiente de reportes diarios ni exportación de reportes PDF. No afirmes que existe esa función solo porque el menú diga Seguimiento.

## 6. Docker y ejecución local

`docker-compose.yml` define:

- `db`: PostgreSQL 16, almacenamiento persistente en `postgres_data` y healthcheck `pg_isready`.
- `backend`: construye `backend/Dockerfile`, toma configuración de archivo de entorno, espera a la base, monta el código y publica el puerto 8000.
- `frontend`: construye `frontend/Dockerfile`, instala Node/dependencias, monta el proyecto y volúmenes separados para `node_modules` y `.next`; publica el puerto 3000 y corre `npm run dev`.

El `backend/entrypoint.sh` espera a PostgreSQL, aplica migraciones, carga usuarios demo solo cuando se habilita la variable correspondiente y arranca Django. El contenedor de frontend corre el servidor de desarrollo. Los comandos exactos de arranque están en README.

Para agregar el escenario de obra completo manualmente, con Docker levantado, `DEBUG=True` y `SEED_DEMO_DATA=true`:

```bash
docker compose exec -T backend python manage.py seed_demo_data
```

El comando es aditivo e idempotente: crea lo que falta y no borra ni reinicia datos. `DEMO-OBRA-001` queda activo, con expediente demostrativo, una estimación firmada/pagada, otra en borrador con evidencia generada y bitácora; `DEMO-OBRA-002` queda registrado sin expediente completo para mostrar por qué no se activa. Los documentos e imágenes son ficticios, no evidencia real. Para iniciar sesión, usa los correos `dependencia@gacm.mx`, `residente@gacm.mx`, `superintendente@gacm.mx`, `supervision@gacm.mx`, `finanzas@gacm.mx` o las cuentas secundarias `residente.demo2@example.test`, `superintendente.demo2@example.test` y `supervision.demo2@example.test`. La contraseña corresponde al valor local de `DEFAULT_USER_PASSWORD`; no la publiques ni la pegues en documentación. La base de datos se comparte entre las cuentas, pero el backend limita los contratos visibles/operables según el rol y la asignación.

Para recorrerlo en el frontend local (normalmente `http://localhost:3000`), inicia sesión como Superintendente y abre **Estimaciones** para revisar el borrador del mes 2 y su evidencia; al presentarlo, cambia a Residente para aprobarlo y después inicia sesión como Residente, Superintendente y Supervisión para completar las firmas. En **Seguimiento** y **Bitácora** puedes ver el avance derivado y las notas del contrato activo. Inicia sesión como `residente.demo2@example.test` para comprobar que solo ve el contrato que tiene asignado, aunque esté incompleto. Cierra sesión al cambiar de cuenta; cada cuenta conserva su propio rol y alcance.

Los volúmenes no son archivos normales del repo: `postgres_data` contiene datos y los volúmenes frontend contienen dependencias/cache. `backend/media/` contiene subidas locales. Antes de copiar el proyecto para Gemini, no metas bases de datos, media privada, `.env`, claves ni credenciales.

## 7. Pruebas y estado de verificación

- `backend/users/tests.py`: autenticación JWT por cookie, validación CSRF e idempotencia/guardas del sembrado demo.
- `backend/estimaciones/tests.py`: cambiar pago con rol Finanzas, negar otro rol y rechazar estimación no firmada.
- Otros flujos tienen reglas documentadas y algunas evidencias históricas en `docs/`, pero no se debe confundir un plan o una corrida pasada con una suite automatizada que corra en cada cambio.
- Comandos recomendados cuando Docker está arriba:

```bash
docker compose exec -T backend python manage.py check
docker compose exec -T backend python manage.py makemigrations --check --dry-run
docker compose exec -T backend python manage.py test
docker compose exec -T frontend npx tsc --noEmit
docker compose exec -T frontend npx eslint .
docker compose config --quiet
```

`npm run build` no se recomienda simultáneamente al `npm run dev` sobre la misma caché `.next` del contenedor actual; README explica que puede requerir reiniciar el frontend.

## 8. Diccionario corto para la exposición

| Término | Explicación sencilla |
|---|---|
| Modelo | Clase Django que representa datos persistidos y relaciones. |
| Migración | Cambio versionado que Django aplica al esquema de PostgreSQL. |
| Serializer | Conversor y validador entre JSON y modelos/valores Python. |
| ViewSet | Conjunto de endpoints relacionados que DRF expone desde una clase. |
| Router | Genera rutas REST a partir de ViewSets. |
| Middleware | Capa que procesa una petición/respuesta en su tránsito por Django. |
| FK | Llave foránea; relación de muchos registros a uno. |
| OneToOne | Relación uno a uno, como contrato-bitácora o contrato-anticipo. |
| Entidad asociativa | Tabla que conecta otras dos y además guarda datos de esa relación; `EstimacionConcepto` conecta estimación y concepto. |
| JWT | Token de autenticación; en este proyecto viaja en cookie httpOnly. |
| CSRF | Protección para que un sitio ajeno no dispare mutaciones autenticadas en el navegador. |
| Endpoint | URL más método HTTP que permite consultar o ejecutar una operación. |
| Curva S | Gráfica de valores acumulados programados y reales a través del tiempo. |
| Auditoría | Registro técnico de quién ejecutó una mutación y qué respuesta HTTP obtuvo. |
| Privado `-` en UML | Notación de diseño; no crea privacidad real en Python/Django. Los campos Django se acceden como atributos Python salvo que se diseñe una capa encapsulada explícita. |

## 9. Prompt seguro para estudiar con Gemini sin subir el código

No adjuntes el ZIP ni pegues archivos fuente en un servicio externo si no tienes autorización para compartirlos. Puedes usar este prompt para pedir tutoría conceptual sin proporcionar el código ni información interna del proyecto:

```text
Actúa como tutor de ingeniería de software para una exposición académica. Quiero aprender cómo se estructura un sistema web típico construido con Django REST Framework, Next.js/TypeScript, PostgreSQL y Docker Compose. No te voy a compartir el ZIP, código fuente, credenciales, nombres de usuarios, datos reales ni rutas privadas del repositorio.

Explícame en español claro, primero con analogías sencillas y luego con términos técnicos:
1. Qué responsabilidades suelen tener frontend, backend, API, base de datos y Docker.
2. Qué hacen generalmente modelos, migraciones, serializers, ViewSets, routers, middleware y permisos en Django REST Framework.
3. Qué hacen páginas App Router, layouts, componentes, hooks, tipos TypeScript y un cliente fetch en Next.js.
4. Cómo se diferencian autenticación, autorización, JWT, cookies httpOnly y CSRF.
5. Cómo modelar de forma genérica una relación muchos-a-muchos con datos adicionales usando una entidad asociativa (por ejemplo, “estimación”, “línea de estimación” y “concepto”), sin afirmar que conoces mi implementación.
6. Diferencias conceptuales entre un libro cronológico de obra (bitácora) y un tablero/reporte derivado de datos; aclara que exportar PDF o generar reportes diarios son funciones aparte.
7. Diferencia entre atributos públicos/privados en UML y el encapsulamiento real en Python.
8. Cómo diseñar criterios de aceptación y pruebas para el camino exitoso, límites, roles incorrectos, errores de validación y fallas inesperadas.

No inventes detalles de mi proyecto. Si necesito una revisión concreta, recuérdame usar una herramienta aprobada para código confidencial o proporcionar solo un resumen no sensible previamente autorizado. Hazme preguntas de exposición de una en una; espera mi respuesta, corrígeme con respeto y luego continúa. Al final, prepara una hoja de repaso de una página con un guion oral de dos minutos y preguntas probables del profesor.
```
