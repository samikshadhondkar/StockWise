from unittest.mock import patch

from django.db import connection
from django.test import Client, TransactionTestCase
from django.urls import reverse

from accounts.models import AdminUser, GoogleIdentity
from accounts.services import GoogleTokenRejected, verify_google_id_token


VALID_PAYLOAD = {
    "sub": "109876543210987654321",
    "email": "new.user@example.com",
    "email_verified": True,
    "name": "New User",
    "given_name": "New",
    "family_name": "User",
    "iss": "https://accounts.google.com",
    "iat": 1,
}


class GoogleAuthenticationTests(TransactionTestCase):
    """Exercise the real HTTP pipeline while mocking only Google's network call."""

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        # `admin_users` is intentionally unmanaged in production. Create its
        # confirmed shape in the disposable SQLite test database only.
        with connection.schema_editor() as schema_editor:
            schema_editor.create_model(AdminUser)

    @classmethod
    def tearDownClass(cls):
        with connection.schema_editor() as schema_editor:
            schema_editor.delete_model(AdminUser)
        super().tearDownClass()

    def setUp(self):
        # Django's normal test flush excludes the deliberately unmanaged legacy
        # table, so reset it explicitly between tests.
        GoogleIdentity.objects.all().delete()
        AdminUser.objects.all().delete()

    def google_login(self, payload=VALID_PAYLOAD):
        with patch("accounts.views.verify_google_id_token", return_value=payload):
            return self.client.post(
                reverse("google-login"), {"id_token": "a.real.token.is.not.used.in.tests"}, content_type="application/json"
            )

    def test_new_verified_google_account_is_created_and_tokens_are_issued(self):
        response = self.google_login()

        self.assertEqual(response.status_code, 201)
        self.assertIn("access", response.data)
        self.assertNotIn("refresh", response.data)
        self.assertIn("stockwise_refresh", response.cookies)
        self.assertEqual(AdminUser.objects.count(), 1)
        self.assertEqual(GoogleIdentity.objects.get().google_subject, VALID_PAYLOAD["sub"])

    def test_existing_google_subject_authenticates_without_duplicate_user(self):
        first = self.google_login()
        second = self.google_login()

        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 200)
        self.assertFalse(second.data["created"])
        self.assertEqual(AdminUser.objects.count(), 1)
        self.assertEqual(GoogleIdentity.objects.count(), 1)

    def test_existing_legacy_email_is_not_linked_automatically(self):
        AdminUser.objects.create(
            username="legacy_admin", password="legacy-hash", full_name="Legacy Admin",
            email=VALID_PAYLOAD["email"], is_active=True,
        )

        response = self.google_login()

        self.assertEqual(response.status_code, 409)
        self.assertEqual(GoogleIdentity.objects.count(), 0)

    def test_invalid_google_token_is_rejected(self):
        with patch("accounts.views.verify_google_id_token", side_effect=GoogleTokenRejected()):
            response = self.client.post(reverse("google-login"), {"id_token": "bad"}, content_type="application/json")

        self.assertEqual(response.status_code, 401)
        self.assertEqual(AdminUser.objects.count(), 0)

    def test_expired_or_wrong_audience_token_is_rejected_by_google_verifier(self):
        with patch("accounts.services.id_token.verify_oauth2_token", side_effect=ValueError("expired or wrong aud")):
            with self.assertRaises(GoogleTokenRejected):
                verify_google_id_token("expired-or-wrong-audience")

    def test_unverified_email_is_rejected(self):
        unverified = {**VALID_PAYLOAD, "email_verified": False}
        with patch("accounts.services.id_token.verify_oauth2_token", return_value=unverified):
            with self.assertRaises(GoogleTokenRejected):
                verify_google_id_token("unverified-email")

    def test_me_refresh_verify_logout_and_protected_health(self):
        login = self.google_login()
        access = login.data["access"]
        authorization = {"HTTP_AUTHORIZATION": f"Bearer {access}"}

        self.assertEqual(self.client.get(reverse("me"), **authorization).status_code, 200)
        self.assertEqual(self.client.get(reverse("database-health"), **authorization).status_code, 200)
        verify = self.client.post(reverse("token-verify"), {"token": access}, content_type="application/json")
        self.assertEqual(verify.status_code, 200)

        # Django's normal test client skips CSRF enforcement. The production
        # middleware plus our explicit cookie endpoint check require the token,
        # and the Google login response has supplied it.
        refresh = self.client.post(reverse("token-refresh"), HTTP_X_CSRFTOKEN=self.client.cookies["csrftoken"].value)
        self.assertEqual(refresh.status_code, 200)
        self.assertIn("access", refresh.data)

        logout = self.client.post(reverse("logout"), HTTP_X_CSRFTOKEN=self.client.cookies["csrftoken"].value)
        self.assertEqual(logout.status_code, 204)
        after_logout = self.client.post(reverse("token-refresh"), HTTP_X_CSRFTOKEN=self.client.cookies["csrftoken"].value)
        self.assertEqual(after_logout.status_code, 401)

    def test_private_endpoints_reject_no_access_token(self):
        self.assertEqual(self.client.get(reverse("me")).status_code, 401)
        self.assertEqual(self.client.get(reverse("database-health")).status_code, 401)
