import json

import requests
from django.conf import settings
from django.contrib.auth import get_user_model
from jose import jwt
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed

User = get_user_model()


class Auth0JWTAuthentication(BaseAuthentication):
    def authenticate(self, request):
        auth = request.headers.get("Authorization", None)
        if not auth:
            return None

        try:
            scheme, token = auth.split()
            if scheme.lower() != "bearer":
                return None
        except ValueError:
            return None

        try:
            jwks = requests.get(settings.AUTH0_JWKS_URL).json()
            unverified_header = jwt.get_unverified_header(token)

            rsa_key = next(
                key for key in jwks["keys"] if key["kid"] == unverified_header["kid"]
            )

            payload = jwt.decode(
                token,
                rsa_key,
                algorithms=["RS256"],
                audience=settings.AUTH0_AUDIENCE,
                issuer=settings.AUTH0_ISSUER,
            )

        except Exception:
            raise AuthenticationFailed("Invalid token")

        email = payload.get("https://my-api-local/email")
        sub = payload.get("sub")

        if not email:
            raise AuthenticationFailed("Token has no email")

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            raise AuthenticationFailed("User not registered")

        return (user, None)
