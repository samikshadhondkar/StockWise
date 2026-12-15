from rest_framework import serializers


class GoogleLoginSerializer(serializers.Serializer):
    id_token = serializers.CharField(trim_whitespace=True, max_length=8192)


class UserSerializer(serializers.Serializer):
    id = serializers.IntegerField(source="admin_id")
    username = serializers.CharField()
    full_name = serializers.CharField()
    email = serializers.EmailField()


class RefreshCookieSerializer(serializers.Serializer):
    refresh = serializers.CharField(required=False, write_only=True)
