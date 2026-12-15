"""Hermetic settings used by the automated authentication tests."""
from .settings import *  # noqa: F403

DEBUG = True
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": BASE_DIR / "test.sqlite3",  # noqa: F405
    }
}
GOOGLE_CLIENT_ID = "test-client.apps.googleusercontent.com"
SECRET_KEY = "tests-only-not-a-production-secret"
SIMPLE_JWT["SIGNING_KEY"] = SECRET_KEY  # noqa: F405
PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]
