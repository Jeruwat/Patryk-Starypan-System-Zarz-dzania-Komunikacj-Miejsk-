from django.shortcuts import get_object_or_404
from rest_framework import status, viewsets
from rest_framework.response import Response
from transport.models import Route, RouteVariant
from transport.permissions import HasPermission
from transport.serializers import RouteVariantSerializer


class RouteVariantViewSet(viewsets.ViewSet):
    permission_classes = [HasPermission]
    permission_classes[0].allowed = ["P", "A", "D"]

    def list(self, request, route_pk=None):
        variants = RouteVariant.objects.filter(
            route_id=route_pk, base_route_variant__isnull=True
        )
        serializer = RouteVariantSerializer(variants, many=True)
        return Response(serializer.data)

    def create(self, request, route_pk=None):
        if request.user.permission not in ["P", "A"]:
            return Response(status=status.HTTP_403_FORBIDDEN)

        route = get_object_or_404(Route, pk=route_pk)

        variant = RouteVariant.objects.create(
            route=route, name=request.data.get("name"),
        )

        serializer = RouteVariantSerializer(variant)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def destroy(self, request, pk=None, route_pk=None):
        variant = get_object_or_404(
            RouteVariant, pk=pk, route_id=route_pk, base_route_variant__isnull=True,
        )
        variant.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
