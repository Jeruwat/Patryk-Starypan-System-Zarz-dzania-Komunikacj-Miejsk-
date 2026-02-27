import requests
from django.conf import settings
from django.contrib.auth import get_user_model
from jose import jwt
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.response import Response
from rest_framework.views import APIView
from transport.serializers import UserSerializer

User = get_user_model()


class RegisterView(APIView):
    authentication_classes = []

    def get(self, request):
        auth = request.headers.get("Authorization")
        if not auth:
            raise AuthenticationFailed("Missing Authorization header")

        try:
            _, token = auth.split()
        except ValueError:
            raise AuthenticationFailed("Invalid Authorization header")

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

        email = payload.get("https://my-api-local/email")
        auth0_id = payload.get("sub")
        name = payload.get("name")

        if not email:
            raise AuthenticationFailed("Token has no email")

        user = User.objects.filter(email=email).first()

        if user and not user.b_registered:
            user.auth0_id = auth0_id
            user.name = name
            user.b_registered = True
            user.save()

        elif not user:
            user = User.objects.create(
                email=email,
                auth0_id=auth0_id,
                name=name,
                permission="U",
                b_registered=True,
            )

        return Response(UserSerializer(user).data)
