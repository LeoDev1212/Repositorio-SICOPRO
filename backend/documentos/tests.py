import tempfile
from datetime import date

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from contracts.models import Contract
from users.models import Contratista, Persona, Role, User


class ContractDocumentAccessTests(TestCase):
    def setUp(self):
        self.media_dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.media_dir.cleanup)
        settings_override = override_settings(MEDIA_ROOT=self.media_dir.name)
        settings_override.enable()
        self.addCleanup(settings_override.disable)

        self.dependencia = User.objects.create_user(
            username="documents-dependencia",
            email="documents-dependencia@example.test",
            password="test-password-only",
            role=Role.DEPENDENCIA,
        )
        self.residente = User.objects.create_user(
            username="documents-residente",
            email="documents-residente@example.test",
            password="test-password-only",
            role=Role.RESIDENTE,
        )
        self.finanzas = User.objects.create_user(
            username="documents-finanzas",
            email="documents-finanzas@example.test",
            password="test-password-only",
            role=Role.FINANZAS,
        )
        contratista = Contratista.objects.create(
            nombre="Constructora de prueba",
            rfc="CPT010101AAA",
        )
        residente = Persona.objects.create(
            nombre="Residente de prueba",
            rfc="RPT010101AAA",
            user=self.residente,
        )
        self.contract = Contract.objects.create(
            no_contrato="DOC-TEST-001",
            monto="25000.00",
            objeto="Obra de prueba",
            plazo_dias=30,
            fecha_inicio=date.today(),
            ubicacion="Ciudad de prueba",
            contratista=contratista,
            residente=residente,
            creado_por=self.dependencia,
        )
        self.client = APIClient()

    def upload(self, user, filename="contrato.pdf", contract=None):
        self.client.force_authenticate(user=user)
        return self.client.post(
            "/api/documentos/archivos/",
            {
                "contrato": str((contract or self.contract).id),
                "bloque": "contrato",
                "nombre": filename,
                "archivo": SimpleUploadedFile(
                    filename,
                    b"document test content",
                    content_type="application/pdf",
                ),
            },
            format="multipart",
        )

    def test_dependencia_can_upload_contract_documents(self):
        response = self.upload(self.dependencia)

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["subido_por"], self.dependencia.id)

    def test_residente_can_still_upload_contract_documents(self):
        response = self.upload(self.residente)

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["subido_por"], self.residente.id)

    def test_finanzas_cannot_upload_contract_documents(self):
        response = self.upload(self.finanzas)

        self.assertEqual(response.status_code, 403)

    def test_residente_cannot_upload_to_a_contract_they_are_not_assigned_to(self):
        other_residente = User.objects.create_user(
            username="documents-other-residente",
            email="documents-other-residente@example.test",
            password="test-password-only",
            role=Role.RESIDENTE,
        )
        other_persona = Persona.objects.create(
            nombre="Otro residente",
            rfc="RPT010101AA2",
            user=other_residente,
        )
        other_contract = Contract.objects.create(
            no_contrato="DOC-TEST-002",
            monto="25000.00",
            objeto="Otra obra de prueba",
            plazo_dias=30,
            fecha_inicio=date.today(),
            ubicacion="Ciudad de prueba",
            contratista=self.contract.contratista,
            residente=other_persona,
            creado_por=self.dependencia,
        )

        response = self.upload(self.residente, contract=other_contract)

        self.assertEqual(response.status_code, 404)

    def test_upload_rejects_unsupported_file_format(self):
        response = self.upload(self.dependencia, filename="contrato.exe")

        self.assertEqual(response.status_code, 400)
        self.assertIn("Formato no permitido", str(response.data))

    def test_dependencia_can_replace_a_contract_document_and_keep_history(self):
        created = self.upload(self.dependencia)
        self.assertEqual(created.status_code, 201)
        document_id = created.data["id"]

        self.client.force_authenticate(user=self.dependencia)
        response = self.client.post(
            f"/api/documentos/archivos/{document_id}/sustituir/",
            {
                "archivo": SimpleUploadedFile(
                    "contrato-nuevo.pdf",
                    b"replacement document content",
                    content_type="application/pdf",
                )
            },
            format="multipart",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["version_anterior"], document_id)
        self.assertEqual(response.data["subido_por"], self.dependencia.id)

        old_version = self.client.get(f"/api/documentos/archivos/{document_id}/")
        self.assertEqual(old_version.status_code, 200)
        self.assertEqual(old_version.data["estado"], "sustituido")
