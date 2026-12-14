import datetime
from decimal import Decimal
from io import BytesIO

from django.conf import settings
from django.contrib.auth.hashers import make_password
from django.core.files.base import ContentFile
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone
from PIL import Image, ImageDraw

from bitacora.models import Bitacora, NotaBitacora, NotaClasificacion
from contracts.models import Contract, ContractStatus
from documentos.models import (
    Anticipo,
    ConceptoCatalogo,
    ContractDocument,
    Garantia,
    ProgramaConceptoMes,
)
from estimaciones.models import (
    Estimacion,
    EstimacionConcepto,
    EstimacionEvento,
    EstimacionStatus,
    EvidenciaFotografica,
    Firma,
)
from users.models import Contratista, EmpresaSupervision, Persona, Role, User


class Command(BaseCommand):
    help = (
        "Agrega un escenario académico ficticio y repetible. No actualiza ni elimina "
        "registros existentes; requiere SEED_DEMO_DATA=true y DEBUG=true o DEMO_MODE=true."
    )

    @transaction.atomic
    def handle(self, *args, **options):
        if not (settings.DEBUG or settings.DEMO_MODE) or not settings.SEED_DEMO_DATA:
            raise CommandError(
                "Este comando requiere DEBUG o DEMO_MODE, y SEED_DEMO_DATA activos."
            )

        call_command("seed_users", verbosity=0)
        actors = self._base_actors()
        second_team = self._create_second_team()

        active_contract, _ = Contract.objects.get_or_create(
            no_contrato="DEMO-OBRA-001",
            defaults={
                "monto": Decimal("1000000.00"),
                "objeto": "Rehabilitación demostrativa de vialidad",
                "descripcion": "Escenario académico con información completamente ficticia.",
                "plazo_dias": 180,
                "fecha_inicio": datetime.date.today() - datetime.timedelta(days=90),
                "ubicacion": "Municipio de Prueba, México",
                "es_retroactivo": True,
                "status": ContractStatus.ACTIVO,
                "contratista": actors["contratista"],
                "empresa_supervision": actors["empresa_supervision"],
                "residente": actors["residente"],
                "supervisor": actors["supervisor"],
                "superintendente": actors["superintendente"],
                "creado_por": actors["dependencia"],
                "fecha_activacion": timezone.now(),
            },
        )
        self._validate_demo_contract(
            active_contract,
            ContractStatus.ACTIVO,
            actors["contratista"],
            actors["empresa_supervision"],
            actors["residente"],
            actors["supervisor"],
            actors["superintendente"],
        )
        self._ensure_documents(active_contract, actors["dependencia"])
        self._ensure_financial_records(active_contract)
        concepts = self._ensure_program(active_contract)
        bitacora = self._ensure_bitacora(active_contract, actors)
        self._ensure_estimations(active_contract, concepts, actors)
        self._ensure_notes(bitacora, actors)

        registered_contract, _ = Contract.objects.get_or_create(
            no_contrato="DEMO-OBRA-002",
            defaults={
                "monto": Decimal("450000.00"),
                "objeto": "Construcción demostrativa de drenaje pluvial",
                "descripcion": (
                    "Contrato registrado con expediente incompleto para mostrar validaciones."
                ),
                "plazo_dias": 120,
                "fecha_inicio": datetime.date.today(),
                "ubicacion": "Localidad de Ejemplo, México",
                "contratista": second_team["contratista"],
                "empresa_supervision": second_team["empresa_supervision"],
                "residente": second_team["residente"],
                "supervisor": second_team["supervisor"],
                "superintendente": second_team["superintendente"],
                "creado_por": actors["dependencia"],
            },
        )
        self._validate_demo_contract(
            registered_contract,
            ContractStatus.REGISTRADO,
            second_team["contratista"],
            second_team["empresa_supervision"],
            second_team["residente"],
            second_team["supervisor"],
            second_team["superintendente"],
        )

        self.stdout.write(
            self.style.SUCCESS(
                "Datos demo listos: DEMO-OBRA-001 (activo, con estimaciones y bitácora) "
                "y DEMO-OBRA-002 (registrado, expediente incompleto). "
                "No se imprimieron contraseñas."
            )
        )

    def _base_actors(self):
        emails = {
            "dependencia": ("dependencia@gacm.mx", Role.DEPENDENCIA),
            "residente": ("residente@gacm.mx", Role.RESIDENTE),
            "superintendente": ("superintendente@gacm.mx", Role.SUPERINTENDENTE),
            "supervisor": ("supervision@gacm.mx", Role.SUPERVISION),
        }
        actors = {}
        for key, (email, role) in emails.items():
            try:
                user = User.objects.get(email=email, role=role)
            except User.DoesNotExist as exc:
                raise CommandError(f"No se encontró la cuenta demo esperada para {role}.") from exc
            actors[key] = user

        try:
            actors["contratista"] = Contratista.objects.get(rfc="CON010101AAA")
            actors["empresa_supervision"] = EmpresaSupervision.objects.get(rfc="SUP010101AAA")
            personas = {
                "residente": Persona.objects.get(rfc="PERE800101AA1"),
                "superintendente": Persona.objects.get(rfc="PESU800101AA1"),
                "supervisor": Persona.objects.get(rfc="PESV800101AA1"),
            }
        except (Contratista.DoesNotExist, EmpresaSupervision.DoesNotExist, Persona.DoesNotExist) as exc:
            raise CommandError("Faltan actores creados por seed_users.") from exc
        for key, persona in personas.items():
            if persona.user_id != actors[key].id:
                raise CommandError(f"La persona demo de {key} está asociada a otra cuenta.")
            actors[key] = persona
        return actors

    def _validate_demo_contract(
        self,
        contract,
        status,
        contractor,
        supervision_company,
        resident,
        supervisor,
        superintendent,
    ):
        expected = {
            "status": status,
            "contratista_id": contractor.id,
            "empresa_supervision_id": supervision_company.id,
            "residente_id": resident.id,
            "supervisor_id": supervisor.id,
            "superintendente_id": superintendent.id,
        }
        if any(getattr(contract, field) != value for field, value in expected.items()):
            raise CommandError(
                f"{contract.no_contrato} ya existe con datos distintos; no se modificó."
            )

    def _create_second_team(self):
        password = make_password(settings.DEFAULT_USER_PASSWORD)
        users = (
            (
                "residente.demo2@example.test",
                "residente-demo2",
                "Residente",
                Role.RESIDENTE,
                "R2",
            ),
            (
                "superintendente.demo2@example.test",
                "superintendente-demo2",
                "Superintendente",
                Role.SUPERINTENDENTE,
                "S2",
            ),
            (
                "supervision.demo2@example.test",
                "supervision-demo2",
                "Supervisor",
                Role.SUPERVISION,
                "V2",
            ),
        )
        created_users = {}
        for email, username, name, role, initials in users:
            user, _ = User.objects.get_or_create(
                email=email,
                defaults={
                    "username": username,
                    "first_name": name,
                    "last_name": "Demo 2",
                    "role": role,
                    "initials": initials,
                    "password": password,
                },
            )
            if user.role != role:
                raise CommandError(f"La cuenta {email} ya existe con un rol distinto.")
            created_users[role] = user

        contractor, _ = Contratista.objects.get_or_create(
            rfc="DEM010101AA1",
            defaults={
                "nombre": "Constructora Ejemplo Dos S.A. de C.V.",
                "representante": "Representante Demo",
                "telefono": "5555550102",
                "correo": "contacto@ejemplo.test",
            },
        )
        supervision_company, _ = EmpresaSupervision.objects.get_or_create(
            rfc="DES010101AA1",
            defaults={
                "nombre": "Supervisión Académica Dos S.C.",
                "representante": "Supervisora Demo",
                "telefono": "5555550103",
                "correo": "supervision@ejemplo.test",
            },
        )
        personas = {}
        for role, rfc, company_field, company in (
            (Role.RESIDENTE, "DERI900101AA1", None, None),
            (Role.SUPERINTENDENTE, "DESU900101AA1", "empresa_contratista", contractor),
            (Role.SUPERVISION, "DESV900101AA1", "empresa_supervision", supervision_company),
        ):
            defaults = {
                "nombre": f"{created_users[role].first_name} Demo 2",
                "correo": created_users[role].email,
                "telefono": "5555550104",
                "user": created_users[role],
            }
            if company_field:
                defaults[company_field] = company
            persona, _ = Persona.objects.get_or_create(rfc=rfc, defaults=defaults)
            if persona.user_id != created_users[role].id:
                raise CommandError(f"La persona demo {rfc} ya está asociada a otra cuenta.")
            personas[role] = persona

        return {
            "contratista": contractor,
            "empresa_supervision": supervision_company,
            "residente": personas[Role.RESIDENTE],
            "superintendente": personas[Role.SUPERINTENDENTE],
            "supervisor": personas[Role.SUPERVISION],
        }

    def _ensure_documents(self, contract, uploader):
        for block, label in ContractDocument.Bloque.choices:
            if ContractDocument.objects.filter(
                contrato=contract, bloque=block, estado=ContractDocument.Estado.VIGENTE
            ).exists():
                continue
            xml = (
                f'<documento-demo bloque="{block}">'
                "<nota>Archivo ficticio para una demostración académica.</nota>"
                "</documento-demo>"
            )
            ContractDocument.objects.create(
                contrato=contract,
                bloque=block,
                nombre=f"Demo - {label}",
                archivo=ContentFile(xml.encode("utf-8"), name=f"demo-{block}.xml"),
                subido_por=uploader,
            )

    def _ensure_financial_records(self, contract):
        Garantia.objects.get_or_create(
            contrato=contract,
            tipo=Garantia.Tipo.CUMPLIMIENTO,
            defaults={
                "numero_fianza": "FICTICIA-DEMO-001",
                "institucion_afianzadora": "Institución de prueba",
                "monto": Decimal("100000.00"),
                "porcentaje_cobertura": Decimal("10.00"),
                "fecha_emision": datetime.date.today(),
                "fecha_vigencia": datetime.date.today() + datetime.timedelta(days=365),
            },
        )
        Anticipo.objects.get_or_create(
            contrato=contract,
            defaults={
                "monto_otorgado": Decimal("100000.00"),
                "porcentaje_retencion_por_estimacion": Decimal("10.00"),
                "monto_amortizado": Decimal("0.00"),
            },
        )

    def _ensure_program(self, contract):
        concept_specs = (
            ("DEMO-001", "Excavación de caja", "m3", Decimal("120.000"), Decimal("1200.00")),
            ("DEMO-002", "Concreto hidráulico", "m3", Decimal("60.000"), Decimal("8500.00")),
        )
        concepts = []
        for key, description, unit, quantity, unit_price in concept_specs:
            concept, _ = ConceptoCatalogo.objects.get_or_create(
                contrato=contract,
                clave=key,
                defaults={
                    "descripcion": description,
                    "unidad": unit,
                    "cantidad": quantity,
                    "precio_unitario": unit_price,
                },
            )
            concepts.append(concept)
            monthly_quantity = quantity / Decimal("6")
            for month in range(1, 7):
                ProgramaConceptoMes.objects.get_or_create(
                    concepto=concept,
                    mes=month,
                    defaults={"cantidad_programada": monthly_quantity},
                )
        return concepts

    def _ensure_bitacora(self, contract, actors):
        bitacora, created = Bitacora.objects.get_or_create(
            contrato=contract,
            defaults={
                "fecha_apertura": datetime.date.today() - datetime.timedelta(days=61),
                "abierta_por": actors["residente"].user,
            },
        )
        if created:
            NotaBitacora.objects.create(
                bitacora=bitacora,
                clasificacion=NotaClasificacion.APERTURA,
                descripcion="Apertura de bitácora de obra para demostración académica.",
                autor=actors["residente"].user,
            )
        return bitacora

    def _ensure_estimations(self, contract, concepts, actors):
        now = timezone.now()
        signed, _ = Estimacion.objects.get_or_create(
            contrato=contract,
            mes_programa=1,
            defaults={
                "status": EstimacionStatus.FIRMADA,
                "pagada": True,
                "creado_por": actors["superintendente"].user,
                "fecha_presentacion": now,
                "fecha_decision_residente": now,
                "fecha_firma_completa": now,
            },
        )
        draft, _ = Estimacion.objects.get_or_create(
            contrato=contract,
            mes_programa=2,
            defaults={
                "status": EstimacionStatus.BORRADOR,
                "creado_por": actors["superintendente"].user,
            },
        )
        first_quantities = (Decimal("10.000"), Decimal("5.000"))
        next_quantities = (Decimal("5.000"), Decimal("3.000"))
        for estimate, quantities in ((signed, first_quantities), (draft, next_quantities)):
            for concept, quantity in zip(concepts, quantities):
                line, _ = EstimacionConcepto.objects.get_or_create(
                    estimacion=estimate,
                    concepto=concept,
                    defaults={"cantidad_ejecutada": quantity},
                )
                if estimate == draft and not line.evidencias.exists():
                    EvidenciaFotografica.objects.create(
                        estimacion_concepto=line,
                        imagen=ContentFile(
                            self._demo_image(), name=f"evidencia-{concept.clave}.png"
                        ),
                        momento=EvidenciaFotografica.Momento.DURANTE,
                        subido_por=actors["superintendente"].user,
                    )

        required_signers = (
            (actors["residente"].user, Role.RESIDENTE),
            (actors["superintendente"].user, Role.SUPERINTENDENTE),
            (actors["supervisor"].user, Role.SUPERVISION),
        )
        for user, role in required_signers:
            Firma.objects.get_or_create(
                estimacion=signed,
                firmante=user,
                defaults={"rol": role},
            )

        for event_type, actor in (
            (EstimacionEvento.Tipo.PRESENTADA, actors["superintendente"].user),
            (EstimacionEvento.Tipo.APROBADA_RESIDENTE, actors["residente"].user),
            (EstimacionEvento.Tipo.FIRMADA, actors["supervisor"].user),
        ):
            if not signed.eventos.filter(tipo=event_type).exists():
                EstimacionEvento.objects.create(
                    estimacion=signed,
                    tipo=event_type,
                    actor=actor,
                    comentario="Registro ficticio de demostración.",
                )

    def _ensure_notes(self, bitacora, actors):
        notes = (
            (
                NotaClasificacion.AVANCE,
                "Avance demostrativo: se ejecutaron trabajos de excavación y concreto.",
            ),
            (
                NotaClasificacion.INCIDENCIA,
                "Incidencia demostrativa: se registró lluvia y se revisó el área de trabajo.",
            ),
        )
        for classification, description in notes:
            if not bitacora.notas.filter(descripcion=description).exists():
                NotaBitacora.objects.create(
                    bitacora=bitacora,
                    clasificacion=classification,
                    descripcion=description,
                    autor=actors["residente"].user,
                    ubicacion="Frente de obra ficticio",
                )

    @staticmethod
    def _demo_image():
        image = Image.new("RGB", (640, 360), "#f2f4f7")
        draw = ImageDraw.Draw(image)
        draw.rectangle((16, 16, 624, 344), outline="#98a2b3", width=3)
        draw.text((40, 40), "EVIDENCIA DEMO - SIN VALOR REAL", fill="#344054")
        draw.text((40, 80), "Imagen generada para pruebas academicas", fill="#475467")
        output = BytesIO()
        image.save(output, format="PNG")
        return output.getvalue()
