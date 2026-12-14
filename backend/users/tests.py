import tempfile
from io import StringIO

from django.conf import settings
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase
from django.test.utils import override_settings
from rest_framework.test import APIClient

from bitacora.models import Bitacora, NotaBitacora
from contracts.models import Contract, ContractStatus
from documentos.models import ContractDocument
from estimaciones.models import Estimacion, EvidenciaFotografica
from users.models import Role, User


class CookieJWTAuthenticationCsrfTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.user = User.objects.create_user(
            username="finance-test",
            email="finance-test@example.test",
            password="test-password-only",
            role=Role.FINANZAS,
        )

    def authenticated_client(self):
        client = APIClient(enforce_csrf_checks=True)
        client.defaults["HTTP_HOST"] = "localhost"
        client.defaults["SERVER_NAME"] = "localhost"
        csrf_response = client.get("/api/auth/csrf/")
        self.assertEqual(csrf_response.status_code, 204)

        login_response = client.post(
            "/api/auth/login/",
            {"email": self.user.email, "password": "test-password-only"},
            format="json",
        )
        self.assertEqual(login_response.status_code, 200)
        return client

    def test_authenticated_mutation_requires_csrf_token(self):
        client = self.authenticated_client()

        response = client.post(
            "/api/notificaciones/marcar_todas_leidas/", {}, format="json"
        )

        self.assertEqual(response.status_code, 403)

    def test_authenticated_mutation_accepts_csrf_cookie_token(self):
        client = self.authenticated_client()
        csrf_token = client.cookies[settings.CSRF_COOKIE_NAME].value

        response = client.post(
            "/api/notificaciones/marcar_todas_leidas/",
            {},
            format="json",
            HTTP_X_CSRFTOKEN=csrf_token,
        )

        self.assertEqual(response.status_code, 200)


@override_settings(DEBUG=True, SEED_DEMO_DATA=True, DEFAULT_USER_PASSWORD="demo-test-password")
class SeedDemoDataCommandTests(TestCase):
    def test_command_creates_coherent_demo_scenario_idempotently(self):
        with tempfile.TemporaryDirectory() as media_root:
            with self.settings(MEDIA_ROOT=media_root):
                call_command("seed_demo_data", stdout=StringIO())
                call_command("seed_demo_data", stdout=StringIO())

        self.assertEqual(Contract.objects.filter(no_contrato__startswith="DEMO-OBRA-").count(), 2)
        active = Contract.objects.get(no_contrato="DEMO-OBRA-001")
        registered = Contract.objects.get(no_contrato="DEMO-OBRA-002")
        self.assertEqual(active.status, ContractStatus.ACTIVO)
        self.assertEqual(registered.status, ContractStatus.REGISTRADO)
        self.assertEqual(
            ContractDocument.objects.filter(contrato=active).count(),
            len(ContractDocument.Bloque.choices),
        )
        self.assertEqual(Estimacion.objects.filter(contrato=active).count(), 2)
        self.assertEqual(
            EvidenciaFotografica.objects.filter(
                estimacion_concepto__estimacion__contrato=active
            ).count(),
            2,
        )
        self.assertEqual(Bitacora.objects.filter(contrato=active).count(), 1)
        self.assertEqual(NotaBitacora.objects.filter(bitacora__contrato=active).count(), 3)
        self.assertEqual(
            User.objects.filter(email__endswith="@example.test").count(),
            3,
        )

    @override_settings(SEED_DEMO_DATA=False)
    def test_command_refuses_to_run_when_demo_seed_is_disabled(self):
        with self.assertRaises(CommandError):
            call_command("seed_demo_data", stdout=StringIO())

    @override_settings(DEBUG=False)
    def test_command_refuses_to_run_outside_debug_mode(self):
        with self.assertRaises(CommandError):
            call_command("seed_demo_data", stdout=StringIO())

    @override_settings(DEBUG=False, DEMO_MODE=True)
    def test_command_allows_explicit_hosted_demo_mode(self):
        with tempfile.TemporaryDirectory() as media_root:
            with self.settings(MEDIA_ROOT=media_root):
                call_command("seed_demo_data", stdout=StringIO())

        self.assertEqual(Contract.objects.filter(no_contrato__startswith="DEMO-OBRA-").count(), 2)
