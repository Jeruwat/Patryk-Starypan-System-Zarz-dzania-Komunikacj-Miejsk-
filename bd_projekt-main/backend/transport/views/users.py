from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from transport.permissions import HasPermission
from transport.serializers import UserSerializer

User = get_user_model()


class CurrentUserView(APIView):
    def get(self, request):
        return Response(UserSerializer(request.user).data)


class UserListCreateView(APIView):
    permission_classes = [HasPermission]
    permission_classes[0].allowed = ["A"]

    def get(self, request):
        users = User.objects.filter(permission__in=["P", "D"])
        return Response(UserSerializer(users, many=True).data)

    def post(self, request):
        email = request.data.get("email")
        permission = request.data.get("permission")

        if permission not in ["U", "P", "D"]:
            return Response(status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.filter(email=email).first()

        if user and user.permission != "A":
            user.permission = permission
            user.save()
        elif not user:
            user = User.objects.create(
                email=email,
                permission=permission,
                b_registered=False,
                created_at=request.user.created_at,
            )

        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)
