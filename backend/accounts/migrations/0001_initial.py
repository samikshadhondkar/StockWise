
# Initial migration for StockWise accounts.
# AdminUser maps to an existing externally managed table.

from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    initial = True

    dependencies = []

    operations = [
        migrations.CreateModel(
            name="AdminUser",
            fields=[
                (
                    "admin_id",
                    models.AutoField(
                        primary_key=True,
                        serialize=False,
                    ),
                ),
                (
                    "username",
                    models.CharField(
                        max_length=50,
                        unique=True,
                    ),
                ),
                (
                    "password",
                    models.CharField(
                        db_column="password_hash",
                        max_length=255,
                    ),
                ),
                (
                    "full_name",
                    models.CharField(
                        max_length=120,
                        null=True,
                    ),
                ),
                (
                    "email",
                    models.EmailField(
                        max_length=150,
                        null=True,
                    ),
                ),
                (
                    "is_active",
                    models.BooleanField(
                        default=True,
                        null=True,
                    ),
                ),
            ],
            options={
                "db_table": "admin_users",
                "managed": False,
            },
        ),
        migrations.CreateModel(
            name="GoogleIdentity",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                (
                    "google_subject",
                    models.CharField(
                        max_length=255,
                        unique=True,
                    ),
                ),
                (
                    "created_at",
                    models.DateTimeField(auto_now_add=True),
                ),
                (
                    "updated_at",
                    models.DateTimeField(auto_now=True),
                ),
                (
                    "user",
                    models.OneToOneField(
                        db_column="admin_id",
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="google_identity",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "db_table": "google_identities",
            },
        ),
    ]
