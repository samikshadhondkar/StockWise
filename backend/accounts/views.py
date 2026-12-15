from django.conf import settings
from django.db import DatabaseError, connection
from django.middleware.csrf import CsrfViewMiddleware, get_token
from rest_framework import status
from rest_framework.exceptions import NotAuthenticated, PermissionDenied
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.serializers import TokenRefreshSerializer, TokenVerifySerializer
from rest_framework_simplejwt.tokens import RefreshToken

from .serializers import GoogleLoginSerializer, UserSerializer
from .services import find_or_create_google_user, verify_google_id_token


def set_refresh_cookie(response: Response, refresh: str) -> None:
    response.set_cookie(
        settings.JWT_REFRESH_COOKIE_NAME,
        refresh,
        max_age=int(settings.SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"].total_seconds()),
        httponly=True,
        secure=settings.JWT_REFRESH_COOKIE_SECURE,
        samesite=settings.JWT_REFRESH_COOKIE_SAMESITE,
        path=settings.JWT_REFRESH_COOKIE_PATH,
    )


def clear_refresh_cookie(response: Response) -> None:
    response.delete_cookie(
        settings.JWT_REFRESH_COOKIE_NAME,
        path=settings.JWT_REFRESH_COOKIE_PATH,
        samesite=settings.JWT_REFRESH_COOKIE_SAMESITE,
    )


def enforce_cookie_csrf(request) -> None:
    """Apply Django's CSRF token check to unsafe cookie-authenticated calls.

    DRF intentionally marks APIViews CSRF-exempt for non-session auth. Refresh
    and logout nevertheless use an HttpOnly cookie, so they opt back in here.
    """
    failure = CsrfViewMiddleware(lambda _request: None).process_view(
        request._request, None, (), {}
    )
    if failure is not None:
        raise PermissionDenied("CSRF validation failed.")


class GoogleClientConfigView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "google_auth"

    def get(self, request):
        if not settings.GOOGLE_CLIENT_ID or settings.GOOGLE_CLIENT_ID.startswith("CHANGE_ME"):
            return Response({"detail": "Google sign-in is not configured."}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        return Response({"client_id": settings.GOOGLE_CLIENT_ID})


class GoogleLoginView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "google_auth"

    def post(self, request):
        serializer = GoogleLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        payload = verify_google_id_token(serializer.validated_data["id_token"])
        user, created = find_or_create_google_user(payload)

        refresh = RefreshToken.for_user(user)
        response = Response(
            {
                "access": str(refresh.access_token),
                "user": UserSerializer(user).data,
                "created": created,
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )
        # Ensures the SPA receives a CSRF cookie before any cookie-authenticated
        # refresh or logout request.  The refresh cookie itself remains unreadable.
        get_token(request._request)
        set_refresh_cookie(response, str(refresh))
        return response


class RefreshAccessTokenView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "google_auth"

    def post(self, request):
        enforce_cookie_csrf(request)
        raw_refresh = request.COOKIES.get(settings.JWT_REFRESH_COOKIE_NAME)
        if not raw_refresh:
            raise NotAuthenticated("No refresh session is available.")
        serializer = TokenRefreshSerializer(data={"refresh": raw_refresh})
        serializer.is_valid(raise_exception=True)
        response = Response({"access": serializer.validated_data["access"]})
        if rotated_refresh := serializer.validated_data.get("refresh"):
            set_refresh_cookie(response, rotated_refresh)
        return response


class LogoutView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        enforce_cookie_csrf(request)
        raw_refresh = request.COOKIES.get(settings.JWT_REFRESH_COOKIE_NAME)
        if not raw_refresh:
            raise NotAuthenticated("No refresh session is available.")
        try:
            RefreshToken(raw_refresh).blacklist()
        except TokenError:
            # Clear an expired/malformed cookie even when it can no longer be blacklisted.
            pass
        response = Response(status=status.HTTP_204_NO_CONTENT)
        clear_refresh_cookie(response)
        return response


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({"user": UserSerializer(request.user).data})


class VerifyTokenView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = TokenVerifySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response({"valid": True})


class HealthView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({"status": "ok", "service": "stockwise-api"})


class DatabaseHealthView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
                cursor.fetchone()
        except DatabaseError:
            return Response({"status": "unavailable"}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        return Response({"status": "ok", "database": "available"})
