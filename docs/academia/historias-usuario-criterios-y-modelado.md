# Historias de usuario, criterios de aceptación y modelado

**Proyecto:** SICOPRO — Sistema de Información y Control de Proyectos de Infraestructura  
**Propósito:** documento de revisión funcional y técnica. Las historias y criterios se derivan de los módulos implementados; los casos identificados como pendientes deben ejecutarse antes de presentarlos como verificados.

## 1. Alcance y actores

| Actor | Necesidad principal |
|---|---|
| Dependencia | Registrar, activar y supervisar contratos; revisar propuestas de convenios y cierres; consultar auditoría. |
| Residente de obra | Administrar bitácora; revisar estimaciones; aprobarlas o rechazarlas; capturar deducciones y participar en firmas. |
| Superintendente | Capturar y presentar estimaciones, adjuntar evidencia y registrar convenios o propuestas de cierre que le correspondan. |
| Supervisión | Consultar contratos asignados, registrar notas de bitácora y firmar estimaciones. |
| Finanzas | Consultar estimaciones y registrar el pago de una estimación firmada. |

Contratista y Empresa de Supervisión son entidades registradas; no son roles de inicio de sesión. El sistema incluye además documentación, seguimiento, notificaciones y auditoría.

## 2. Historias de usuario

| ID | Historia de usuario | Valor para el usuario | Criterios relacionados |
|---|---|---|---|
| HU-01 | Como persona de **Dependencia**, quiero registrar un contrato y sus responsables para centralizar su información y comenzar su control. | Tener un registro único, identificable y asignado. | CA-01 a CA-04 |
| HU-02 | Como persona de **Dependencia**, quiero activar un contrato cuando su documentación requerida esté completa para distinguir contratos listos para ejecución. | Evitar iniciar flujos de obra con expedientes incompletos. | CA-05 |
| HU-03 | Como **Residente**, quiero abrir la bitácora y registrar notas cronológicas para dejar evidencia de los hechos de obra. | Mantener una historia de obra consultable e íntegra. | CA-06 a CA-08 |
| HU-04 | Como **Superintendente**, quiero preparar una estimación con cantidades ejecutadas y evidencia para solicitar la revisión del avance. | Respaldar cantidades y facilitar la validación del avance. | CA-09 a CA-12 |
| HU-05 | Como **Residente**, quiero aprobar o rechazar una estimación con motivo cuando corresponda para comunicar una decisión trazable. | Evitar decisiones sin fundamento y permitir correcciones. | CA-13 |
| HU-06 | Como **Residente, Superintendente y Supervisión**, quiero firmar una estimación aprobada para completar su flujo de autorización. | Registrar la participación de los tres responsables. | CA-14 |
| HU-07 | Como persona de **Finanzas**, quiero marcar como pagada una estimación firmada para llevar su seguimiento financiero. | Distinguir estimaciones autorizadas de las efectivamente pagadas. | CA-15 |
| HU-08 | Como usuario asignado al contrato, quiero consultar el seguimiento, la documentación y mis notificaciones para conocer el estado de mis actividades. | Tener información operativa relevante sin ver datos de otros usuarios o contratos. | CA-16 |
| HU-09 | Como persona de **Dependencia**, quiero gestionar convenios y cierres conforme a sus estados y requisitos para actualizar el monto, plazo o situación del contrato. | Conservar el historial y aplicar cambios solo cuando se aprueban. | CA-17 |
| HU-10 | Como persona de **Dependencia**, quiero consultar la auditoría de las mutaciones de API para conocer quién realizó cada acción y su resultado. | Dar seguimiento a acciones exitosas y fallidas sin guardar el cuerpo de datos. | CA-18 |
| HU-11 | Como persona de **Dependencia o Residente**, quiero consultar, cargar y sustituir archivos del expediente contractual para mantener la documentación vigente y completar los requisitos de activación. | Localizar el expediente por contrato, clasificar sus archivos y conservar versiones anteriores. | CA-19 |

## 3. Criterios de aceptación

Estos criterios se redactan como resultados observables. Los códigos HTTP indicados corresponden a la API; el frontend debe mostrar un mensaje entendible y conservar al usuario en contexto cuando una operación se rechace.

| Criterio | Dado | Cuando | Entonces |
|---|---|---|---|
| CA-01 | Dependencia autenticada y datos válidos | Registra un contrato con número único, monto mayor a $10,000 y plazo mínimo de 30 días | La API crea el contrato, registra quién lo creó, calcula la fecha de término y responde `201`. |
| CA-02 | Un contrato nuevo | El monto es exactamente $10,000.00 o menor | La operación no se guarda; responde `400` con error asociado al campo monto. |
| CA-03 | Un contrato nuevo | El plazo es de 29 días o menos | La operación no se guarda; responde `400` con error asociado al campo plazo. Un plazo de 30 días sí es válido. |
| CA-04 | Existe un contrato con el mismo número, fecha inicial pasada no retroactiva o contratista inhabilitado vigente | Dependencia intenta registrar el contrato | La API rechaza la operación con `400`, indica el dato que incumple la regla y no crea un registro parcial. |
| CA-05 | Contrato registrado | Dependencia intenta activarlo primero con algún bloque documental requerido faltante y después con los bloques requeridos completos | En el primer intento responde `400` indicando que falta documentación y mantiene `registrado`; cuando están completos, activa el contrato y fija la fecha de activación. |
| CA-06 | Contrato activo y residente asignado autenticado | El residente abre una bitácora para ese contrato | Se crea una sola bitácora con fecha de apertura y una nota de apertura automática; si falla la operación, no queda una bitácora sin su nota. |
| CA-07 | Bitácora abierta | Un usuario asignado permitido agrega una nota | La nota recibe el siguiente número consecutivo. Una nota existente no se puede editar ni borrar desde la API. |
| CA-08 | Bitácora abierta | El residente intenta cerrarla sin motivo, con motivo y luego agregar una nota a la bitácora cerrada | Sin motivo responde `400` y no cierra; con motivo registra la nota de cierre y cierra; después del cierre no admite nuevas notas. |
| CA-09 | Contrato asignado y activo con ciclo de estimación habilitado | El Superintendente crea una estimación para un mes válido | La estimación queda en borrador, con número consecutivo y conceptos derivados del catálogo/programa según corresponda. No se permite duplicar el mismo mes dentro del contrato. |
| CA-10 | Estimación en borrador | No hay conceptos con cantidad ejecutada mayor que cero | Al presentarla, responde `400` con el motivo; conserva el borrador y no crea eventos de presentación. |
| CA-11 | Estimación en borrador con cantidad ejecutada positiva | Falta evidencia fotográfica en alguno de los conceptos reportados | Al presentarla, responde `400`, identifica el/los concepto(s) sin evidencia y no cambia el estado. |
| CA-12 | Estimación con al menos un concepto reportado y evidencia suficiente | El contrato está en la ventana permitida, tiene bitácora abierta y no se omite un mes anterior | Al presentarla, cambia a revisión del Residente, registra el evento y la nota de avance automática de bitácora. Fuera de ventana, sin bitácora o fuera del orden FIFO, responde `400` con una explicación y no altera el estado. |
| CA-13 | Estimación en revisión del Residente | El Residente intenta rechazar sin motivo, y después con motivo; también puede aprobarla | El rechazo sin motivo se rechaza con `400`; el rechazo con motivo registra evento y devuelve la estimación a borrador; la aprobación registra evento y avanza el estado. Un actor no autorizado recibe `403`. |
| CA-14 | Estimación aprobada por el Residente | Los tres roles requeridos (Residente, Superintendente y Supervisión) firman | Cada persona puede firmar una vez; al completar las tres firmas, la estimación pasa a `firmada`. Una firma repetida o una firma en estado no elegible no se acepta. |
| CA-15 | Estimación firmada | Finanzas cambia el indicador de pago; se repite el intento con estimación sin firmar y con rol distinto | Finanzas puede cambiar `pagada` sin cambiar el estado `firmada`; una estimación no firmada responde `400` y otro rol responde `403`. |
| CA-16 | Dos usuarios o roles con asignaciones diferentes | Consultan contratos, bitácoras, estimaciones y notificaciones | Cada usuario solo ve los recursos de su ámbito y sus notificaciones. Una acción sin permiso devuelve `403`; un recurso fuera del ámbito no debe revelar sus datos. Seguimiento solo está disponible para los roles autorizados. |
| CA-17 | Convenio o proceso de cierre en un estado dado | El usuario intenta una transición válida e inválida, incluyendo omitir un dato o documento obligatorio | Solo se aplica una transición habilitada y se registran los eventos; si falta un requisito o el estado no permite la acción, responde `400` con mensaje específico, sin aplicar cambios parciales. La aprobación de convenio actualiza monto/plazo/cantidades vigentes según su tipo. |
| CA-18 | Usuario autenticado realiza una mutación de API cubierta por auditoría | La respuesta resulta exitosa o es rechazada por validación/permisos | Se registra método, actor, acción, ruta, código de respuesta y fecha; la respuesta original al cliente se mantiene y no se guarda el payload. Solo Dependencia consulta el registro. |
| CA-19 | Contrato accesible por el usuario; Dependencia o Residente autenticados | Consulta, carga y sustitución de archivos; además, un rol de solo lectura intenta cargar | El repositorio permite filtrar por contrato, bloque, estado y nombre, y muestra metadatos y enlace al archivo. Dependencia y Residente pueden cargar o sustituir archivos válidos; la versión anterior queda como `sustituido`. Solo se aceptan PDF, JPG/JPEG, PNG, DWG o XML de hasta 50 MB. Otro rol recibe `403` al intentar escribir. El contrato solo queda documentalmente completo cuando hay al menos un archivo vigente en cada uno de los seis bloques. Los nombres específicos de documentos legales por bloque deben ser definidos por la institución; el sistema solo define las categorías. |

## 4. Matriz de pruebas de aceptación

### 4.1 Casos funcionales y de límites

| ID de prueba | Criterios | Escenario / datos | Resultado esperado | Estado de evidencia |
|---|---|---|---|---|
| CP-01 | CA-01, CA-02 | Monto `$10,000.00`, plazo 30 | `400`, sin contrato creado. | Documentado en `plan-contratos.md`; no se ejecutó en esta revisión. |
| CP-02 | CA-01 | Monto `$10,000.01`, plazo 30 | `201`; fecha término calculada. | Documentado en `plan-contratos.md`; no se ejecutó en esta revisión. |
| CP-03 | CA-01, CA-03 | Monto válido, plazo 29 y luego 30 | 29: `400`; 30: `201`. | Documentado en `plan-contratos.md`; no se ejecutó en esta revisión. |
| CP-04 | CA-04 | Número repetido; fecha pasada sin marcar retroactivo; contratista inhabilitado | `400` en cada intento, sin registro nuevo. | Pendiente de ejecución automatizada. |
| CP-05 | CA-05 | Activar con un bloque requerido faltante y después completar todos los bloques | Primero `400`, estado sin cambio; después activa con fecha. | Pendiente de ejecución automatizada. |
| CP-06 | CA-06 | Residente asignado abre bitácora; intenta abrir una segunda; otro rol intenta abrir la primera | Primer intento crea bitácora + nota; segundo se rechaza; rol no permitido recibe `403`. | Reglas descritas en `plan-bitacora.md`; pendiente de ejecutar. |
| CP-07 | CA-07, CA-08 | Crear dos notas; actualizar una; cerrar sin motivo; cerrar con motivo; escribir tras el cierre | Números consecutivos; actualización no permitida; cierre sin motivo `400`; cierre válido con nota automática; escritura posterior rechazada. | Reglas descritas en `plan-bitacora.md`; pendiente de ejecutar. |
| CP-08 | CA-10 | Presentar estimación sin cantidades ejecutadas | `400`, estado continúa en borrador, sin evento de presentación. | Regla RN-EST-005; pendiente de ejecutar en prueba aislada. |
| CP-09 | CA-11 | Presentar concepto con cantidad ejecutada, sin evidencia | `400`, se identifica la clave del concepto y no cambia el estado. | Regla RN-EST-006; pendiente de ejecutar en prueba aislada. |
| CP-10 | CA-12 | Presentar sin bitácora; fuera de ventana; saltar un mes; y luego presentar en orden dentro de ventana | Cada caso inválido responde `400` sin cambio; el caso válido avanza a revisión y escribe evento/notificación/nota aplicable. | Escenarios descritos en `plan-estimaciones.md`; pendiente de repetir como suite automatizada. |
| CP-11 | CA-13 | Rechazo sin motivo, con motivo; aprobación por rol no permitido | Sin motivo `400`; con motivo se devuelve a borrador; actor no permitido `403`. | Pendiente de ejecución automatizada. |
| CP-12 | CA-14 | Tres firmas de roles distintos y repetición de una firma | La tercera firma completa el flujo; repetición no duplica firma y responde con error controlado. | Pendiente de ejecución automatizada. |
| CP-13 | CA-15 | Finanzas cambia pago en estimación firmada, en borrador; residente intenta cambiar pago | Caso válido `200`; borrador `400`; rol incorrecto `403`. | **Ejecutado en Docker:** los 3 casos de `EstimacionPagoApiTests` pasaron. |
| CP-14 | CA-16 | Consultar una notificación propia y una ajena; recurso de contrato no asignado; ruta solo Dependencia desde otro rol | No se filtran datos ajenos; acceso prohibido `403` o recurso fuera del ámbito no encontrado (`404`), según endpoint. | Pendiente de ejecución automatizada. |
| CP-15 | CA-17 | Convenio incompleto al aprobar; convenio válido aprobado; acción no válida por estado | Incompleto/estado no válido: `400` sin efectos; válido: actualiza los valores vigentes y registra evento. | Reglas descritas en `plan-estimaciones.md`; falta suite integral negativa. |
| CP-16 | CA-17 | Cierre omite requisito documental/dato y luego lo completa | Primero `400` con mensaje concreto y sin cambio parcial; después transición válida. | Flujos y validaciones descritos en `plan-cierre.md`; falta suite integral negativa. |
| CP-17 | CA-18 | Mutación exitosa y mutaciones que devuelven `400` y `403` | Cada mutación autenticada genera registro de auditoría con el código correcto; el middleware no convierte la respuesta en `500`. | Regla descrita en `plan-auditoria.md`; pendiente de prueba automatizada específica. |
| CP-18 | CA-19 | Dependencia carga y sustituye un PDF; Residente carga un archivo permitido; intenta cargar a un contrato no asignado; Finanzas intenta cargar; usa un tipo no permitido y un archivo mayor de 50 MB | Dependencia y Residente reciben `201` en cargas válidas; la sustitución conserva la versión anterior como `sustituido`; el contrato no asignado devuelve `404`; Finanzas recibe `403`; formato y tamaño inválidos reciben `400` sin guardar archivos. | Prueba automatizada cubre permisos, contrato no asignado, formato y versionado; el límite de tamaño sigue pendiente de ejecución automatizada. |

### 4.2 Manejo transversal de errores

| ID de prueba | Entrada o condición | Resultado verificable |
|---|---|---|
| CE-01 | JSON mal formado o campo obligatorio omitido | Respuesta controlada `400` en formato JSON; el frontend informa qué dato corregir cuando el backend proporciona el detalle. |
| CE-02 | Usuario sin sesión o sesión expirada | Respuesta `401`; el cliente intenta refrescar una vez y, si no puede, dirige a inicio de sesión. |
| CE-03 | Usuario autenticado sin permiso o sin token CSRF válido en una mutación | `403`; no se ejecuta la mutación. |
| CE-04 | Identificador inexistente | `404`; la interfaz muestra estado no encontrado o mensaje de operación fallida, no una pantalla rota. |
| CE-05 | Error inesperado del servidor | No exponer traza ni secretos al usuario; registrar el error en logs y devolver una respuesta `5xx` controlada. Marcar como defecto para investigar, no como rechazo de negocio. |
| CE-06 | Falla de red o respuesta no JSON | La interfaz muestra un mensaje alternativo entendible; no interpreta la falla como éxito ni deja un estado de carga permanente. |
| CE-07 | Archivo vacío, extensión/contenido incorrecto o archivo superior al límite | Rechazar con mensaje y código controlados, sin guardar metadatos/archivo incompletos. Confirmar las restricciones vigentes del serializer antes de fijar valores límite del caso. |

### 4.3 Cómo decidir si un caso pasó

Un caso pasa únicamente si se verifica tanto la respuesta visible como la persistencia:

1. Preparar datos aislados y anotar actor, rol, contrato, estado y entradas.
2. Ejecutar la acción desde la interfaz o la API autenticada.
3. Comprobar código HTTP, mensaje para el usuario y estado que presenta la interfaz.
4. Consultar el recurso en la API/base de prueba para confirmar la transición o que no hubo escritura parcial.
5. Si es una mutación, comprobar eventos/notificaciones/auditoría que deban generarse y confirmar que no se generaron los que no corresponden.
6. Repetir con el límite válido, un valor fuera del límite, rol incorrecto, objeto fuera de asignación y datos incompletos.

No se debe afirmar que el sistema “nunca arroja excepciones”. El objetivo verificable es que las entradas y condiciones de negocio previstas se conviertan en errores controlados (por ejemplo, `400`, `401`, `403` o `404`), y que una excepción inesperada no se oculte ni se presente como éxito.

## 5. Evaluación del manejo de errores en el proyecto

### Lo que ya existe

- Django REST Framework convierte errores de validación de serializers y permisos en respuestas HTTP JSON en vez de exponer una excepción Python directamente.
- `frontend/lib/api.ts` conserva estado y cuerpo de los errores en `ApiError`; varias páginas extraen el detalle y muestran mensajes alternativos para problemas de conexión.
- Las mutaciones con cookie JWT requieren CSRF; hay pruebas para mutación sin token (`403`) y con token válido.
- El middleware de auditoría atrapa un fallo de registro para no tumbar la petición de negocio, pero lo escribe con `logger.exception`; no lo ignora en silencio.
- La auditoría registra mutaciones fallidas además de exitosas, según la especificación del módulo.

### Resultados de ejecución en Docker (2026-11-08)

| Comprobación | Resultado |
|---|---|
| `docker compose ps` | Backend y frontend activos; PostgreSQL saludable. |
| `docker compose exec -T backend python manage.py check` | Pasó; no se encontraron problemas del sistema. |
| `docker compose exec -T backend python manage.py makemigrations --check --dry-run` | Pasó; no hay cambios de modelos pendientes de migración. |
| `docker compose exec -T backend python manage.py test` | Pasó: 5 pruebas, incluyendo CSRF (2) y pago de estimaciones (3). |
| `docker compose exec -T frontend npx tsc --noEmit` | Pasó; sin errores de TypeScript. |
| `docker compose exec -T frontend npx eslint .` | Pasó sin errores; 2 advertencias existentes (`<img>` sin optimización y `window.location.href`). |
| `docker compose config --quiet` | Pasó; configuración Compose válida. |
| HTTP `GET /` del frontend y `GET /login` | La raíz redirige con `307` a `/login`; la página de login responde `200`. |
| HTTP `GET /api/auth/csrf/` del backend | Responde `204`, como corresponde al endpoint de token CSRF. |

Durante las pruebas backend, PyJWT emitió una advertencia de que la clave HMAC local tiene 23 bytes, menos de los 32 recomendados. No hizo fallar las pruebas; conviene cambiar `SECRET_KEY` por una clave de desarrollo de al menos 32 caracteres. No se ejecutó `npm run build`: el frontend estaba corriendo en modo desarrollo y el README advierte que compartir la caché `.next` con un build puede afectar ese servidor.

Esta ejecución valida salud/configuración del proyecto y las 5 pruebas automatizadas existentes. **No equivale a ejecutar todos los escenarios CP-01–CP-17 y CE-01–CE-07**; los que no tienen cobertura automatizada siguen pendientes de validación funcional.

### Qué falta verificar/mejorar

- No hay un handler global personalizado que unifique el formato de todas las respuestas inesperadas. Una excepción no prevista aún puede ser un `500`; los criterios deben distinguir errores de negocio esperados de defectos inesperados.
- La suite automatizada del backend detectada en el repositorio contiene pruebas de autenticación/CSRF y del pago de estimaciones. No se encontró una suite equivalente para todas las validaciones de contratos, estimaciones, bitácora, convenios, cierres y auditoría.
- `docs/operacion/prueba-integracion.md` registra una corrida histórica de integración de **25/25 verificaciones** (fecha indicada en ese archivo), pero esa evidencia no reemplaza pruebas negativas automatizadas ni confirma por sí sola el estado actual.
- Algunas páginas usan un mensaje alternativo genérico cuando la respuesta no se puede interpretar. Verificar que se muestre un mensaje comprensible y que errores de validación con múltiples campos no oculten los detalles importantes.

**Conclusión para revisión:** existen fundamentos de validación y manejo de errores; la afirmación prudente es que el sistema gestiona varios errores previstos y tiene cobertura automatizada parcial. Los escenarios pendientes de la matriz deben implementarse/ejecutarse para sostener que cada flujo y sus peores casos funcionan.

### Respuesta técnica a las observaciones académicas

#### Relación entre Estimación y ConceptoCatalogo

La relación no es directa: Django usa `EstimacionConcepto` como entidad asociativa/tabla intermedia. `Estimacion` tiene `ForeignKey(contrato, related_name="estimaciones")`, mientras que `EstimacionConcepto` contiene dos llaves foráneas:

- `estimacion = ForeignKey(Estimacion, on_delete=CASCADE, related_name="conceptos")`.
- `concepto = ForeignKey(ConceptoCatalogo, on_delete=PROTECT, related_name="estimacion_conceptos")`.

Por ello, una estimación accede a sus conceptos ejecutados con `estimacion.conceptos` y cada línea asociada accede al concepto mediante `estimacion_concepto.concepto`. La restricción `unique_together=("estimacion","concepto")` impide duplicar el mismo concepto dentro de una estimación. Además, `EstimacionConcepto` conserva datos propios del reporte periódico —cantidad acumulada anterior, cantidad ejecutada, precio unitario snapshot e importe— y mantiene mediciones/evidencias asociadas. El diagrama ahora refleja esta relación mediante la entidad intermedia y no necesita triangular a través de `Contrato`.

#### Reportes frente a Bitácora

SICOPRO sí tiene una sección de seguimiento, pero no es una app independiente ni genera reportes PDF, reportes diarios ni exportaciones. El backend expone la acción derivada `GET /api/contratos/{id}/seguimiento/` en `ContractViewSet`. El frontend consume esta ruta en `/seguimiento` y `/seguimiento/{id}`, y presenta:

- monto vigente y ejecutado;
- saldo y porcentaje de avance financiero;
- anticipo y fondo de garantía;
- Curva S acumulada programada contra avance real;
- conteo por estado;
- notas de bitácora clasificadas como avance o incidencia.

Los datos del reporte se calculan desde `ProgramaConceptoMes`, `ConceptoCatalogo`, `Estimacion`/`EstimacionConcepto` y `NotaBitacora`; por eso no existe un modelo persistente propio de reportes. La Bitácora es un registro cronológico e inmutable por contrato que contiene apertura, notas, incidencias, avances, cambios y cierre. El seguimiento es una vista consultiva que agrega indicadores financieros/físicos y filtra algunas notas. Por tanto, no son el mismo concepto ni están confundidos en el código: la Bitácora es fuente de datos operativa y el módulo de Seguimiento/Reportes es la consolidación visual derivada.

No se encontró una exportación PDF ni un modelo/dominio “Reporte” o “Reporte Diario” en `backend/` o `frontend/`. La observación académica queda atendida mostrando explícitamente el bloque **Reportes y seguimiento derivado**; su alcance actual debe presentarse como consulta/tablero, no como generación documental de reportes.

## 6. Diccionario de datos

Los nombres son los campos del modelo Django. `FK` significa llave foránea; `1:1` relación uno a uno; `PK` es llave primaria generada por Django. Los tipos `Char`, `Text`, `Date`, `DateTime`, `Decimal`, `Bool`, `Int`, `File`, `JSON` y `IP` corresponden respectivamente a texto corto, texto largo, fecha, fecha-hora, decimal fijo, booleano, entero, archivo, JSON y dirección IP. Los campos con valores calculados/read-only se indican como tales.

### Diccionario de datos principal (entidades núcleo)

Esta tabla resume los datos esenciales para explicar el sistema. Es una tabla Markdown normal, no Mermaid: puedes copiarla a este documento o a Word. El diccionario detallado que sigue documenta también las entidades secundarias y los campos adicionales.

| Entidad | Campo | Tipo | Llave / regla | Descripción |
|---|---|---|---|---|
| `users.User` | `id` | BigAutoField | PK | Identificador generado por Django. |
| `users.User` | `email` | EmailField | Único, obligatorio | Correo e identificador para iniciar sesión. |
| `users.User` | `role` | CharField(20) | Obligatorio; valor de catálogo | Rol: dependencia, residente, superintendente, supervision o finanzas. |
| `users.User` | `initials` | CharField(4) | Opcional | Iniciales que se muestran en la interfaz. |
| `users.Persona` | `id` | BigAutoField | PK | Identificador de la persona participante. |
| `users.Persona` | `nombre` | CharField(255) | Obligatorio | Nombre de la persona. |
| `users.Persona` | `rfc` | CharField(13) | Obligatorio | RFC ficticio de la persona. |
| `users.Persona` | `telefono`, `correo` | CharField(20), EmailField | Opcionales | Datos de contacto, respectivamente. |
| `users.Persona` | `user` | OneToOne FK a `User` | Nullable | Cuenta asociada, si la persona tiene acceso al sistema. |
| `contracts.Contract` | `id` | BigAutoField | PK | Identificador generado. |
| `contracts.Contract` | `no_contrato` | CharField(50) | Único, obligatorio | Número del contrato. |
| `contracts.Contract` | `monto` | Decimal(14,2) | Obligatorio | Monto original del contrato. |
| `contracts.Contract` | `plazo_dias` | PositiveIntegerField | Obligatorio | Plazo original en días. |
| `contracts.Contract` | `fecha_inicio`, `fecha_termino` | DateField | Obligatorios; término calculado al guardar | Fechas contractuales de inicio y término. |
| `contracts.Contract` | `status` | CharField(20) | Catálogo de estados | Estado: registrado, activo, en_cierre o cerrado. |
| `contracts.Contract` | `contratista`, `residente`, `creado_por` | FK | Obligatorias | Empresa contratista, persona residente y usuario que registró el contrato. |
| `contracts.Contract` | `supervisor`, `superintendente`, `empresa_supervision` | FK | Opcionales | Personal y empresa de supervisión asignados. |
| `documentos.ConceptoCatalogo` | `id` | BigAutoField | PK | Identificador generado. |
| `documentos.ConceptoCatalogo` | `contrato` | FK a `Contract` | Obligatoria | Contrato propietario del concepto. |
| `documentos.ConceptoCatalogo` | `clave` | CharField(50) | Única dentro del contrato | Clave de identificación del concepto. |
| `documentos.ConceptoCatalogo` | `descripcion`, `unidad` | CharField(500), CharField(20) | Obligatorios | Descripción y unidad de medición, respectivamente. |
| `documentos.ConceptoCatalogo` | `cantidad`, `precio_unitario` | Decimal(14,3), Decimal(14,2) | Positivos | Cantidad autorizada original y precio unitario. |
| `documentos.ConceptoCatalogo` | `importe` | Decimal(16,2) | Calculado al guardar | Resultado de cantidad por precio unitario. |
| `documentos.ProgramaConceptoMes` | `id` | BigAutoField | PK | Identificador generado. |
| `documentos.ProgramaConceptoMes` | `concepto` | FK a `ConceptoCatalogo` | Obligatoria | Concepto al que se programa la cantidad mensual. |
| `documentos.ProgramaConceptoMes` | `mes`, `cantidad_programada` | PositiveIntegerField, Decimal(14,3) | Combinación concepto/mes única | Mes de programa y cantidad prevista. |
| `estimaciones.Estimacion` | `id` | BigAutoField | PK | Identificador generado. |
| `estimaciones.Estimacion` | `contrato`, `creado_por` | FK | Obligatorias | Contrato estimado y usuario que creó la estimación. |
| `estimaciones.Estimacion` | `numero`, `mes_programa` | PositiveIntegerField | Número único por contrato | Consecutivo de estimación y mes al que corresponde. |
| `estimaciones.Estimacion` | `periodo_inicio`, `periodo_fin` | DateField | Obligatorios | Periodo cubierto por la estimación. |
| `estimaciones.Estimacion` | `status`, `pagada` | CharField(25), BooleanField | Estado de catálogo; pagada inicia en falso | Etapa del flujo y marca de pago. |
| `estimaciones.Estimacion` | `importe_neto` | Decimal calculado | Propiedad; no es columna | Importe después de IVA, amortizaciones y deducciones. |
| `estimaciones.EstimacionConcepto` | `id` | BigAutoField | PK | Identificador de la línea. |
| `estimaciones.EstimacionConcepto` | `estimacion`, `concepto` | FK a `Estimacion`, FK a `ConceptoCatalogo` | Pareja única por estimación | Conecta una estimación con un concepto ejecutado. |
| `estimaciones.EstimacionConcepto` | `cantidad_ejecutada`, `cantidad_acumulada_anterior` | Decimal(14,3) | La acumulada anterior es de solo lectura | Cantidad ejecutada en el periodo y cantidad reconocida previamente. |
| `estimaciones.EstimacionConcepto` | `precio_unitario`, `importe` | Decimal(14,2), Decimal(16,2) | Precio es snapshot; importe calculado | Precio guardado para esta línea e importe de la ejecución. |
| `bitacora.Bitacora` | `id` | BigAutoField | PK | Identificador generado. |
| `bitacora.Bitacora` | `contrato` | OneToOne FK a `Contract` | Obligatoria; una bitácora como máximo por contrato | Contrato al que pertenece la bitácora. |
| `bitacora.Bitacora` | `estado`, `fecha_apertura`, `fecha_cierre` | CharField(10), DateField | Cierre opcional | Estado y fechas de apertura/cierre. |
| `bitacora.NotaBitacora` | `id` | BigAutoField | PK | Identificador generado. |
| `bitacora.NotaBitacora` | `bitacora`, `autor` | FK | Obligatorias | Bitácora que contiene la nota y usuario que la registra. |
| `bitacora.NotaBitacora` | `numero` | PositiveIntegerField | Único dentro de la bitácora | Consecutivo de la nota. |
| `bitacora.NotaBitacora` | `clasificacion`, `descripcion` | CharField(15), TextField | Obligatorios | Tipo de nota y su contenido. |

### Usuarios y asignaciones

| Entidad | Campo | Tipo | Significado / restricción |
|---|---|---|---|
| `users.User` | `id` | PK | Identificador del usuario. |
| | `username`, `password`, `first_name`, `last_name`, `is_active`, `is_staff`, `is_superuser`, `last_login`, `date_joined` | Django Auth | Campos heredados de `AbstractUser`; contraseña almacenada como hash por Django. |
| | `email` | Email único | Correo e identificador de inicio de sesión. |
| | `role` | Char(20) | Uno de: dependencia, residente, superintendente, supervision, finanzas. |
| | `initials` | Char(4), opcional | Iniciales para presentación en la interfaz. |
| `users.Contratista` | `id` | PK | Identificador. |
| | `nombre` | Char(255); `rfc` | Nombre y RFC ficticio (Char(13)). |
| | `representante` | Char(255), opcional; `telefono` | Contacto (Char(20), opcional). |
| | `correo` | Email, opcional | Contacto de la empresa. |
| | `inhabilitado` | Bool | Indica inhabilitación para contratar. |
| | `fecha_fin_inhabilitacion` | Date, nullable; `motivo_inhabilitacion` | Vigencia y motivo; sin fecha final la inhabilitación continúa vigente. |
| `users.EmpresaSupervision` | `id` | PK | Identificador. |
| | `nombre`, `rfc`, `representante`, `telefono`, `correo` | Char/Email | Datos de la empresa y contacto; RFC Char(13), opcionales de contacto. |
| `users.Persona` | `id` | PK | Identificador de la persona asignada. |
| | `nombre`, `rfc`, `telefono`, `correo` | Char/Email | Datos de contacto; RFC Char(13), contacto opcional. |
| | `empresa_contratista` | FK nullable → Contratista | Empresa de la persona superintendente. |
| | `empresa_supervision` | FK nullable → EmpresaSupervision | Empresa de la persona supervisora. |
| | `user` | FK 1:1 nullable → User | Cuenta de acceso asociada, si existe. |

### Contratos y documentos

| Entidad | Campo | Tipo | Significado / restricción |
|---|---|---|---|
| `contracts.Contract` | `id` | PK | Identificador. |
| | `no_contrato` | Char(50), único | Número identificador del contrato. |
| | `monto` | Decimal(14,2) | Monto original; validación de negocio: estrictamente mayor a 10,000. |
| | `objeto`, `descripcion`, `ubicacion` | Char(255), Text, Char(255) | Objeto, descripción opcional y ubicación de la obra. |
| | `plazo_dias` | PositiveInt | Plazo original; mínimo 30 días. |
| | `fecha_inicio`, `fecha_termino` | Date | Inicio capturado y término calculado al guardar. |
| | `es_retroactivo` | Bool | Permite una fecha de inicio pasada. |
| | `status` | Char(20) | registrado, activo, en_cierre o cerrado. |
| | `contratista`, `residente`, `creado_por` | FK obligatoria | Contratista, persona residente y usuario que creó el contrato. |
| | `empresa_supervision`, `supervisor`, `superintendente` | FK nullable | Empresa y personas asignadas. |
| | `fecha_creacion`, `fecha_activacion` | DateTime | Alta automática y activación opcional. |
| | `monto_vigente`, `plazo_vigente_dias`, `fecha_termino_vigente`, `fondo_garantia_acumulado` | Calculados | Propiedades de lectura, no columnas persistidas. |
| `documentos.ConceptoCatalogo` | `id`, `contrato` | PK, FK | Identificador y contrato propietario. |
| | `clave`, `descripcion`, `unidad` | Char(50/500/20) | Identificación, texto y unidad de medida. |
| | `cantidad` | Decimal(14,3) | Cantidad original positiva. |
| | `precio_unitario` | Decimal(14,2) | Precio positivo. |
| | `importe` | Decimal(16,2), calculado | Cantidad por precio unitario. |
| | `no_sujeto_ajuste_costos` | Bool | Indica excepción de ajuste de costos. |
| | *(restricción)* | | `clave` única dentro de un contrato. |
| `documentos.ProgramaConceptoMes` | `id`, `concepto` | PK, FK | Identificador y concepto programado. |
| | `mes` | PositiveInt | Mes de programa; único por concepto y dentro del plazo. |
| | `cantidad_programada` | Decimal(14,3) | Cantidad programada para ese mes. |
| `documentos.ContractDocument` | `id`, `contrato`, `subido_por` | PK, FK | Documento, contrato y usuario que lo subió. |
| | `bloque`, `nombre`, `archivo` | Char(20), Char(255), File | Bloque requerido, nombre y archivo. Bloques: catálogo, programa, garantías, amortización, jurídico y contrato. La aplicación no prescribe el nombre exacto de cada documento legal. |
| | `formato`, `tamano`, `hash_sha256` | Calculados | Formato, tamaño y hash SHA-256 del archivo. |
| | `estado` | Char(15) | vigente o sustituido. Se permiten PDF, JPG/JPEG, PNG, DWG y XML, con un máximo de 50 MB por archivo. |
| | `version_anterior` | FK 1:1 nullable → ContractDocument | Documento reemplazado, si aplica. |
| | `ip_origen`, `fecha_carga` | IP nullable, DateTime | Origen de la carga y fecha automática. Dependencia y Residente pueden cargar/sustituir; los demás roles con acceso consultan. |
| `documentos.Garantia` | `id`, `contrato` | PK, FK | Identificador y contrato; tipo único por contrato. |
| | `tipo`, `numero_fianza`, `institucion_afianzadora` | Char | Tipo, número e institución. |
| | `monto`, `porcentaje_cobertura` | Decimal | Importe y cobertura porcentual. |
| | `fecha_emision`, `fecha_vigencia` | Date | Fechas de emisión y vigencia. |
| | `dias_alerta` | JSON | Días configurados para alertas (por omisión 30, 15 y 5). |
| | `estado` | Calculado | vigente, por vencer o vencida según fecha/umbrales. |
| `documentos.Anticipo` | `id`, `contrato` | PK, FK 1:1 | Un anticipo por contrato. |
| | `monto_otorgado`, `monto_amortizado` | Decimal(14,2) | Monto otorgado y acumulado amortizado. |
| | `porcentaje_retencion_por_estimacion` | Decimal(5,2) | Porcentaje retenido en cada estimación. |
| | `saldo_pendiente` | Calculado | Otorgado menos amortizado. |
| `documentos.ConvenioModificatorio` | `id`, `contrato`, `creado_por` | PK, FK | Convenio, contrato y creador. |
| | `numero` | PositiveInt | Secuencia por contrato; única junto con contrato. |
| | `tipo`, `justificacion`, `status` | Char, Text, Char | Tipo de ampliación, justificación y estado (borrador/aprobado/rechazado). |
| | `monto_delta`, `dias_delta` | Decimal(14,2), Int | Cambios de monto y plazo. |
| | `documento`, `formato`, `tamano`, `hash_sha256` | File + calculados | Documento opcional y metadatos. |
| | `motivo_rechazo` | Text | Motivo de rechazo, opcional. |
| | `aprobado_por`, `fecha_aprobacion` | FK nullable, DateTime nullable | Aprobador y fecha de aprobación. |
| | `fecha_creacion` | DateTime | Alta automática. |
| `documentos.ConvenioModificatorioConcepto` | `id`, `convenio`, `concepto` | PK, FK | Enlace del convenio con un concepto del mismo contrato. |
| | `cantidad_delta` | Decimal(14,3) | Aumento/reducción de cantidad; único por convenio y concepto. |

### Estimaciones y bitácora

| Entidad | Campo | Tipo | Significado / restricción |
|---|---|---|---|
| `estimaciones.Estimacion` | `id`, `contrato`, `creado_por` | PK, FK | Estimación, contrato y usuario creador. |
| | `numero` | PositiveInt | Secuencia única por contrato. |
| | `mes_programa` | PositiveInt | Mes de programa; solo una estimación por mes/contrato. |
| | `periodo_inicio`, `periodo_fin` | Date | Periodo asociado al mes. |
| | `status` | Char(25) | borrador, revisión Residente, rechazada, aprobada, pendiente de firma o firmada. |
| | `pagada` | Bool | Indicador de pago; Finanzas lo cambia en estimación firmada. |
| | `iva_tasa`, `porcentaje_fondo_garantia`, `porcentaje_cinco_al_millar` | Decimal(5,2) | Tasas utilizadas para los cálculos. |
| | `penalizaciones`, `otras_deducciones` | Decimal(14,2) | Deducciones manuales. |
| | `motivo_penalizacion`, `motivo_otras_deducciones`, `motivo_rechazo` | Text | Motivos asociados. |
| | `fecha_presentacion`, `fecha_decision_residente`, `fecha_notificacion_dependencia`, `fecha_firma_completa` | DateTime nullable | Marcas de tiempo del flujo. |
| | `fecha_creacion` | DateTime | Alta automática. |
| | `subtotal`, `iva`, `importe_bruto`, `amortizacion_anticipo`, `fondo_garantia`, `retencion_cinco_al_millar`, `importe_neto` | Calculados | Importes derivados; el neto no puede ser menor que cero. |
| `estimaciones.EstimacionConcepto` | `id`, `estimacion`, `concepto` | PK, FK | Línea de concepto incluida; única por estimación/concepto. |
| | `cantidad_acumulada_anterior` | Decimal(14,3) | Cantidad validada previamente; solo lectura. |
| | `cantidad_ejecutada` | Decimal(14,3) | Cantidad reportada en esta estimación. |
| | `precio_unitario` | Decimal(14,2) | Snapshot del catálogo. |
| | `importe` | Decimal(16,2), calculado | Cantidad ejecutada por precio. |
| | `cantidad_acumulada`, `cantidad_pendiente` | Calculados | Valores derivados respecto a cantidad vigente. |
| `estimaciones.GeneradorElemento` | `id`, `estimacion_concepto` | PK, FK | Detalle de medición. |
| | `elemento` | Char(100); `cantidad_n`, `largo`, `ancho`, `alto` | Descripción y factores decimales; dimensiones pueden ser nulas. |
| | `parcial` | Decimal(14,3), calculado | Parcial N×L×A×H; vuelve a calcular cantidad ejecutada. |
| | `observaciones` | Text; `orden` | Nota opcional y posición de despliegue. |
| `estimaciones.EvidenciaFotografica` | `id`, `estimacion_concepto`, `subido_por` | PK, FK | Evidencia, línea de estimación y usuario que la subió. |
| | `imagen` | File | Archivo de evidencia fotográfica. |
| | `formato`, `tamano`, `hash_sha256` | Calculados | Metadatos de archivo. |
| | `momento` | Char(10) | antes, durante o después; opcional. |
| | `ip_origen`, `fecha_carga` | IP nullable, DateTime | Origen y fecha de carga. |
| `estimaciones.Firma` | `id`, `estimacion`, `firmante` | PK, FK | Firma y usuario. |
| | `rol` | Char(20); `fecha_firma` | Rol registrado y fecha automática; una firma por usuario/estimación. |
| `estimaciones.EstimacionEvento` | `id`, `estimacion`, `actor` | PK, FK | Evento, estimación y usuario que actuó. |
| | `tipo`, `comentario`, `fecha` | Char(25), Text, DateTime | Acción, comentario opcional y fecha automática. |
| `bitacora.Bitacora` | `id`, `contrato` | PK, FK 1:1 | Una bitácora por contrato. |
| | `estado` | Char(10) | abierta o cerrada. |
| | `fecha_apertura`, `fecha_cierre` | Date, nullable | Apertura y cierre. La apertura no puede ser futura. |
| | `abierta_por`, `cerrada_por` | FK, FK nullable → User | Responsables. |
| | `fecha_creacion` | DateTime | Alta automática. |
| `bitacora.NotaBitacora` | `id`, `bitacora`, `autor` | PK, FK | Nota, bitácora y usuario autor. |
| | `numero` | PositiveInt | Consecutivo único dentro de la bitácora. |
| | `clasificacion`, `descripcion` | Char(15), Text | Tipo (apertura/avance/modificación/incidencia/calidad/seguridad/comunicación/cierre) y contenido obligatorio. |
| | `ubicacion`, `causa`, `solucion`, `prevencion`, `responsable` | Char/Text | Detalles opcionales. |
| | `consecuencia_economica` | Decimal(14,2), nullable | Importe económico relacionado. |
| | `fecha_atencion` | Date, nullable | Fecha de atención. |
| | `nota_referencia` | FK nullable → NotaBitacora | Nota relacionada para aclaración/corrección. |
| | `estimacion`, `cierre` | FK nullable | Estimación o cierre que originó una nota automática. |
| | `fecha` | DateTime | Fecha de creación automática. |

### Cierre, notificaciones y auditoría

| Entidad | Campo | Tipo | Significado / restricción |
|---|---|---|---|
| `cierre.Suspension` | `id`, `contrato`, `registrada_por` | PK, FK | Suspensión, contrato y usuario que registra. |
| | `causal`, `motivo` | Char(20), Text | Causal y justificación. |
| | `fecha_inicio`, `fecha_fin` | Date, nullable | Periodo; fin nulo indica suspensión activa. |
| | `es_indeterminada` | Bool | Indica plazo de suspensión no determinado. |
| | `monto_gastos_no_recuperables` | Decimal(14,2) | Gastos registrados. |
| | `resuelta_por`, `fecha_resolucion` | FK nullable, DateTime nullable | Responsable y fecha de resolución. |
| | `fecha_registro` | DateTime | Alta automática. |
| | `dias_suspendidos`, `activa` | Calculados | Duración y condición actual. |
| `cierre.Cierre` | `id`, `contrato`, `iniciado_por` | PK, FK | Proceso de cierre, contrato y usuario iniciador. |
| | `tipo`, `status`, `motivo` | Char(25), Char(15), Text | Tipo (cumplimiento/anticipada/rescisión administrativa/judicial), estado y justificación. |
| | `suspension_origen` | FK nullable → Suspension | Suspensión asociada a terminación anticipada. |
| | `notificado_por`, `fecha_notificacion_inicio` | FK nullable, DateTime nullable | Quién y cuándo notificó el inicio efectivo. |
| | `estimacion_liquidacion` | FK nullable → Estimacion | Estimación de liquidación por cumplimiento. |
| | `fecha_acta_entrega_recepcion`, `documento_acta_entrega` | Date nullable, File nullable | Fecha y acta de entrega-recepción. |
| | `fecha_notificacion_incumplimiento`, `alegatos_contratista`, `fecha_alegatos` | DateTime nullable, Text, DateTime nullable | Datos del procedimiento administrativo. |
| | `se_rescinde`, `fecha_resolucion` | Bool nullable, DateTime nullable | Resultado y fecha de resolución. |
| | `documento_acta_circunstanciada` | File nullable | Acta requerida en tipos aplicables. |
| | `fecha_resolucion_judicial`, `monto_resolucion_judicial` | Date/Decimal nullable | Resolución judicial externa registrada. |
| | `monto_trabajos_ejecutados`, `monto_penas_convencionales`, `monto_gastos_no_recuperables` | Decimal(14,2) | Componentes del finiquito. |
| | `fecha_finiquito`, `documento_finiquito`, `finiquitado_por` | DateTime/File/FK nullable | Fecha, documento y usuario de finiquito. |
| | `*_formato`, `*_tamano`, `*_hash_sha256` | Calculados | Metadatos de actas y finiquito. |
| | `fecha_creacion` | DateTime | Alta automática. |
| | `fecha_limite_alegatos`, `fecha_limite_resolucion_rescision`, `aceptada_tacitamente`, `anticipo_no_amortizado`, `importe_neto_finiquito` | Calculados | Plazos, bandera informativa y valores derivados. |
| `cierre.CierreEvento` | `id`, `cierre`, `actor` | PK, FK | Evento, proceso y usuario. |
| | `tipo`, `comentario`, `fecha` | Char(31), Text, DateTime | Transición, comentario opcional y fecha automática. |
| `notificaciones.Notificacion` | `id`, `destinatario` | PK, FK → User | Notificación privada del destinatario. |
| | `tipo`, `mensaje`, `enlace` | Char(30), Text, Char(255) | Categoría, mensaje y destino opcional. |
| | `leida` | Bool | Estado de lectura. |
| | `fecha_creacion` | DateTime | Fecha automática. No hay creación manual expuesta en la API. |
| `auditoria.AuditoriaEvento` | `id`, `actor` | PK, FK nullable → User | Evento y actor; actor pasa a nulo si se elimina el usuario. |
| | `metodo`, `accion` | Char(6), Char(50) | Verbo HTTP y acción DRF. |
| | `modulo`, `recurso` | Char(50), Char(50) | Aplicación y entidad. |
| | `objeto_id` | PositiveInt nullable | Identificador de ruta, cuando existe. |
| | `ruta` | Char(255); `status_code` | Ruta y resultado HTTP. |
| | `ip` | IP nullable; `fecha` | Dirección IP y fecha automática. No almacena el payload. |

## 7. Diagrama de clases (Mermaid)

Copia el contenido del bloque en [Mermaid Live Editor](https://mermaid.live). El diagrama muestra entidades y asociaciones del dominio, no cada columna. Los atributos usan `-` como decisión de diseño para indicar estado encapsulado; esto no significa que Python/Django impida el acceso directo a los campos del modelo.

```mermaid
classDiagram
    class User {
        -email
        -role
        -is_active
    }
    class Persona {
        -nombre
        -rfc
    }
    class Contratista {
        -nombre
        -inhabilitado
    }
    class EmpresaSupervision {
        -nombre
        -rfc
    }
    class Contract {
        -no_contrato
        -monto
        -plazo_dias
        -status
    }
    class ContractDocument {
        -bloque
        -estado
        -hash_sha256
    }
    class ConceptoCatalogo {
        -clave
        -cantidad
        -precio_unitario
    }
    class ProgramaConceptoMes {
        -mes
        -cantidad_programada
    }
    class Garantia {
        -tipo
        -monto
        -fecha_vigencia
    }
    class Anticipo {
        -monto_otorgado
        -monto_amortizado
    }
    class ConvenioModificatorio {
        -numero
        -tipo
        -status
        -monto_delta
        -dias_delta
    }
    class ConvenioModificatorioConcepto {
        -cantidad_delta
    }
    class Estimacion {
        -numero
        -mes_programa
        -status
        -pagada
        -importe_neto
    }
    class EstimacionConcepto {
        -estimacion
        -concepto
        -cantidad_acumulada_anterior
        -cantidad_ejecutada
        -precio_unitario
        -importe
    }
    class GeneradorElemento {
        -elemento
        -parcial
    }
    class EvidenciaFotografica {
        -imagen
        -momento
    }
    class Firma {
        -rol
        -fecha_firma
    }
    class EstimacionEvento {
        -tipo
        -fecha
    }
    class Bitacora {
        -estado
        -fecha_apertura
        -fecha_cierre
    }
    class NotaBitacora {
        -numero
        -clasificacion
        -descripcion
    }
    class Suspension {
        -causal
        -fecha_inicio
        -fecha_fin
    }
    class Cierre {
        -tipo
        -status
        -motivo
    }
    class CierreEvento {
        -tipo
        -fecha
    }
    class Notificacion {
        -tipo
        -leida
        -fecha_creacion
    }
    class AuditoriaEvento {
        -metodo
        -accion
        -status_code
        -fecha
    }

    Contratista "0..1" <-- "0..*" Persona : empresa contratista
    EmpresaSupervision "0..1" <-- "0..*" Persona : empresa supervisora
    User "0..1" <-- "0..1" Persona : cuenta
    Contratista "1" <-- "0..*" Contract : contratista
    EmpresaSupervision "0..1" <-- "0..*" Contract : supervisa
    Persona "1" <-- "0..*" Contract : residente
    Persona "0..1" <-- "0..*" Contract : supervisor
    Persona "0..1" <-- "0..*" Contract : superintendente
    User "1" <-- "0..*" Contract : creado por
    Contract "1" --> "0..*" ContractDocument : documentos
    ContractDocument "0..1" --> "0..1" ContractDocument : version anterior / nueva
    User "1" <-- "0..*" ContractDocument : subido por
    Contract "1" o-- "0..*" ConceptoCatalogo : catalogo
    ConceptoCatalogo "1" --> "0..*" ProgramaConceptoMes : programa
    Contract "1" --> "0..*" Garantia : garantias
    Contract "1" --> "0..1" Anticipo : anticipo
    Contract "1" --> "0..*" ConvenioModificatorio : convenios
    User "1" <-- "0..*" ConvenioModificatorio : creado por
    User "0..1" <-- "0..*" ConvenioModificatorio : aprobado por
    ConvenioModificatorio "1" --> "0..*" ConvenioModificatorioConcepto : ajustes
    ConceptoCatalogo "1" <-- "0..*" ConvenioModificatorioConcepto : concepto
    Contract "1" --> "0..*" Estimacion : estimaciones
    User "1" <-- "0..*" Estimacion : creado por
    Estimacion "1" *-- "0..*" EstimacionConcepto : contiene líneas ejecutadas
    ConceptoCatalogo "1" <-- "0..*" EstimacionConcepto : concepto asociado
    EstimacionConcepto "1" --> "0..*" GeneradorElemento : mediciones
    EstimacionConcepto "1" --> "0..*" EvidenciaFotografica : evidencia
    Estimacion "1" --> "0..*" Firma : firmas
    User "1" <-- "0..*" Firma : firmante
    Estimacion "1" --> "0..*" EstimacionEvento : historial
    User "1" <-- "0..*" EstimacionEvento : actor
    Contract "1" --> "0..1" Bitacora : bitacora
    User "1" <-- "0..*" Bitacora : abierta por
    User "0..1" <-- "0..*" Bitacora : cerrada por
    Bitacora "1" --> "0..*" NotaBitacora : notas
    User "1" <-- "0..*" NotaBitacora : autor
    NotaBitacora "0..1" <-- "0..*" NotaBitacora : nota de referencia
    Estimacion "0..1" <-- "0..*" NotaBitacora : estimacion relacionada
    Cierre "0..1" <-- "0..*" NotaBitacora : cierre relacionado
    Contract "1" --> "0..*" Suspension : suspensiones
    User "1" <-- "0..*" Suspension : registrada por
    User "0..1" <-- "0..*" Suspension : resuelta por
    Contract "1" --> "0..*" Cierre : cierres
    Suspension "0..1" <-- "0..*" Cierre : suspension origen
    Estimacion "0..1" <-- "0..*" Cierre : estimacion liquidacion
    User "1" <-- "0..*" Cierre : iniciado por
    User "0..1" <-- "0..*" Cierre : notificado por
    User "0..1" <-- "0..*" Cierre : finiquitado por
    Cierre "1" --> "0..*" CierreEvento : historial
    User "1" <-- "0..*" CierreEvento : actor
    User "1" <-- "0..*" Notificacion : destinatario
    User "0..1" <-- "0..*" AuditoriaEvento : actor
```

## 8. Diagrama de Arquitectura (Mermaid)

```mermaid
flowchart LR
    PersonaUsuario[Usuario por rol]
    subgraph Frontend[Frontend - Next.js y TypeScript]
        Vistas[Páginas y módulos]
        SeguimientoUI[Seguimiento y reportes derivados - Curva S y resumen]
        ClienteAPI[Cliente API y manejo de errores]
        Cookies[Cookies JWT y token CSRF]
        Vistas --> ClienteAPI
        SeguimientoUI --> ClienteAPI
        Cookies --> ClienteAPI
    end
    subgraph Backend[Backend - Django REST Framework]
        Router[Rutas API]
        Auth[Autenticacion JWT y permisos por rol]
        Middleware[Middleware de auditoria]
        Contratos[Contratos y acción seguimiento en ContractViewSet]
        Documentos[Documentacion y convenios]
        Estimaciones[Estimaciones y firmas]
        Bitacora[Bitacora]
        Cierre[Cierre y suspension]
        Notificaciones[Notificaciones y servicios]
        Auditoria[Consulta de auditoria]
        Router --> Auth
        Auth --> Contratos
        Auth --> Documentos
        Auth --> Estimaciones
        Auth --> Bitacora
        Auth --> Cierre
        Auth --> Notificaciones
        Auth --> Auditoria
        Middleware -. registra mutaciones .-> Auditoria
        Estimaciones --> Notificaciones
        Cierre --> Notificaciones
        Contratos -. acción de lectura agrega .-> Documentos
        Contratos -. acción de lectura agrega .-> Estimaciones
    end
    subgraph Persistencia[Persistencia]
        DB[(PostgreSQL)]
        Archivos[(Media local de archivos)]
    end
    PersonaUsuario --> Frontend
    ClienteAPI <-->|HTTP JSON y archivos; cookie y CSRF| Router
    ClienteAPI -. GET seguimiento .-> Contratos
    ClienteAPI -. lee notas avance/incidencia .-> Bitacora
    Contratos --> DB
    Documentos --> DB
    Estimaciones --> DB
    Bitacora --> DB
    Cierre --> DB
    Notificaciones --> DB
    Auditoria --> DB
    Documentos --> Archivos
    Estimaciones --> Archivos
    Cierre --> Archivos
```

## 9. Referencias de implementación

- Modelos y rutas: `backend/users/`, `backend/contracts/`, `backend/documentos/`, `backend/estimaciones/`, `backend/bitacora/`, `backend/cierre/`, `backend/notificaciones/` y `backend/auditoria/`.
- Reglas detalladas de negocio: [`plan-contratos.md`](../planeacion/plan-contratos.md), [`plan-estimaciones.md`](../planeacion/plan-estimaciones.md), [`plan-bitacora.md`](../planeacion/plan-bitacora.md), [`plan-cierre.md`](../planeacion/plan-cierre.md), [`plan-notificaciones.md`](../planeacion/plan-notificaciones.md) y [`plan-auditoria.md`](../planeacion/plan-auditoria.md).
- Evidencia histórica de integración: [`prueba-integracion.md`](../operacion/prueba-integracion.md).
- Para ejecutar los diagramas, abre [Mermaid Live Editor](https://mermaid.live), pega **un solo bloque Mermaid a la vez** y exporta la imagen si se requiere anexarla al reporte.
