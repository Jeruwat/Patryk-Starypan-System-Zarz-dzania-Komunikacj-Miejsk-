from rest_framework import status
from rest_framework.response import Response
from rest_framework.viewsets import ViewSet
from transport.models import Route
from transport.permissions import HasPermission
from transport.serializers import RouteSerializer


class RouteViewSet(ViewSet):
    permission_classes = [HasPermission]
    permission_classes[0].allowed = ["P", "A", "D"]

    def list(self, request):
        routes = Route.objects.all()
        return Response(RouteSerializer(routes, many=True).data)

    def create(self, request):
        if request.user.permission not in ["P", "A"]:
            return Response(status=status.HTTP_403_FORBIDDEN)

        serializer = RouteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def destroy(self, request, pk=None):
        Route.objects.filter(pk=pk).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
