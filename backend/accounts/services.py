"""Google token verification and safe identity linking."""
from __future__ import annotations

from hashlib import sha256
from time import time
from typing import Any

from django.conf import settings
from django.db import IntegrityError, transaction
from django.utils.crypto import get_random_string
from google.auth.exceptions import TransportError
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from rest_framework.exceptions import APIException, ValidationError

from .models import AdminUser, GoogleIdentity

GOOGLE_ISSUERS = {"accounts.google.com", "https://accounts.google.com"}


class GoogleIdentityConflict(APIException):
    status_code = 409
    default_detail = "An existing StockWise account uses this email. Sign in through its approved method before linking Google."
    default_code = "email_already_in_use"


class GoogleTokenRejected(APIException):
    status_code = 401
    default_detail = "The Google credential could not be verified."
    default_code = "invalid_google_token"


class GoogleVerificationUnavailable(APIException):
    status_code = 503
    default_detail = "Google sign-in verification is temporarily unavailable. Please try again."
    default_code = "google_verification_unavailable"


def verify_google_id_token(raw_token: str) -> dict[str, Any]:
    """Verify cryptographic signature, Google issuer, audience and token time claims."""
    if not settings.GOOGLE_CLIENT_ID or settings.GOOGLE_CLIENT_ID.startswith("CHANGE_ME"):
        raise APIException("Google sign-in is not configured on this server.")

    try:
        payload = id_token.verify_oauth2_token(
            raw_token,
            google_requests.Request(),
            settings.GOOGLE_CLIENT_ID,
            clock_skew_in_seconds=settings.GOOGLE_TOKEN_CLOCK_SKEW_SECONDS,
        )
    except TransportError as exc:
        raise GoogleVerificationUnavailable() from exc
    except (ValueError, TypeError) as exc:
        raise GoogleTokenRejected() from exc

    if payload.get("iss") not in GOOGLE_ISSUERS:
        raise GoogleTokenRejected("The Google token issuer is not allowed.")
    if not payload.get("sub") or not payload.get("email"):
        raise GoogleTokenRejected("The Google token is missing required identity claims.")

    email_verified = payload.get("email_verified")
    if email_verified is not True and str(email_verified).lower() != "true":
        raise GoogleTokenRejected("Google has not verified this email address.")

    try:
        issued_at = int(payload["iat"])
    except (KeyError, TypeError, ValueError) as exc:
        raise GoogleTokenRejected("The Google token has no valid issued-at claim.") from exc
    if issued_at > time() + settings.GOOGLE_TOKEN_CLOCK_SKEW_SECONDS:
        raise GoogleTokenRejected("The Google token was issued in the future.")

    return payload


def _google_username(subject: str) -> str:
    """Create a deterministic, non-email username that fits the legacy schema."""
    digest = sha256(subject.encode("utf-8")).hexdigest()[:24]
    return f"google_{digest}"


@transaction.atomic
def find_or_create_google_user(payload: dict[str, Any]) -> tuple[AdminUser, bool]:
    """Return the account linked to `sub`, never linking an old email account automatically."""
    subject = str(payload["sub"])
    identity = (
        GoogleIdentity.objects.select_for_update()
        .select_related("user")
        .filter(google_subject=subject)
        .first()
    )
    if identity:
        if not identity.user.is_active:
            raise GoogleTokenRejected("This StockWise account is inactive.")
        return identity.user, False

    email = str(payload["email"]).strip().lower()
    # The legacy schema has no verified-email marker.  Matching an address alone
    # therefore cannot prove the current user controls that legacy account.
    if AdminUser.objects.filter(email__iexact=email).exists():
        raise GoogleIdentityConflict()

    name = str(payload.get("name") or payload.get("given_name") or email).strip()[:255]
    username = _google_username(subject)
    try:
        user = AdminUser.objects.create(
            username=username,
            password="!" + get_random_string(40),
            full_name=name,
            email=email,
            is_active=True,
        )
        GoogleIdentity.objects.create(user=user, google_subject=subject)
    except IntegrityError as exc:
        # Handles a simultaneous first sign-in for the same stable Google subject.
        identity = GoogleIdentity.objects.select_related("user").filter(google_subject=subject).first()
        if identity:
            return identity.user, False
        raise GoogleIdentityConflict() from exc

    return user, True
