from django.urls import path

from .views import (
    DatabaseHealthView,
    GoogleClientConfigView,
    GoogleLoginView,
    HealthView,
    LogoutView,
    MeView,
    RefreshAccessTokenView,
    VerifyTokenView,
)

urlpatterns = [
    path("auth/google/config/", GoogleClientConfigView.as_view(), name="google-config"),
    path("auth/google/", GoogleLoginView.as_view(), name="google-login"),
    path("auth/token/refresh/", RefreshAccessTokenView.as_view(), name="token-refresh"),
    path("auth/logout/", LogoutView.as_view(), name="logout"),
    path("auth/me/", MeView.as_view(), name="me"),
    path("auth/token/verify/", VerifyTokenView.as_view(), name="token-verify"),
    path("health/", HealthView.as_view(), name="health"),
    path("health/database/", DatabaseHealthView.as_view(), name="database-health"),
]
