
"""Mappings for StockWise administrator and Google identity tables."""
from django.conf import settings
from django.db import models


class AdminUser(models.Model):
    """Maps to the existing externally managed MySQL admin_users table."""

    admin_id = models.AutoField(primary_key=True)
    username = models.CharField(max_length=50, unique=True)
    password = models.CharField(
        max_length=255,
        db_column="password_hash",
    )
    full_name = models.CharField(max_length=120, null=True)
    email = models.EmailField(max_length=150, null=True)
    is_active = models.BooleanField(default=True, null=True)

    USERNAME_FIELD = "username"
    EMAIL_FIELD = "email"
    REQUIRED_FIELDS = []

    class Meta:
        managed = False
        db_table = "admin_users"

    @property
    def is_authenticated(self):
        return True

    @property
    def is_anonymous(self):
        return False

    def get_username(self):
        return self.username

    def __str__(self):
        return self.username


class GoogleIdentity(models.Model):
    """One verified Google subject per StockWise administrator."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="google_identity",
        db_column="admin_id",
    )
    google_subject = models.CharField(max_length=255, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "google_identities"

    def __str__(self):
        return self.google_subject
