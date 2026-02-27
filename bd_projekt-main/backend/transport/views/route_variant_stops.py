# transport/views/route_variant_stops.py
from django.db import transaction
from rest_framework import status
from rest_framework.response import Response
from rest_framework.viewsets import ViewSet
from transport.models import RouteVariantStop
from transport.permissions import HasPermission
from transport.serializers import (
    RouteVariantStopInputSerializer,
    RouteVariantStopListSerializer,
)


class RouteVariantStopViewSet(ViewSet):
    permission_classes = [HasPermission]

    def list(self, request, route_pk=None, route_variant_pk=None):
        self.permission_classes[0].allowed = ["P", "A", "D", "U"]
        qs = (
            RouteVariantStop.objects.filter(route_variant_id=route_variant_pk)
            .select_related("stop")
            .order_by("time_from_start")
        )
        serializer = RouteVariantStopListSerializer(qs, many=True)
        return Response(serializer.data)

    @transaction.atomic
    def create(self, request, route_pk=None, route_variant_pk=None):
        self.permission_classes[0].allowed = ["P", "A"]

        serializer = RouteVariantStopInputSerializer(data=request.data, many=True)
        serializer.is_valid(raise_exception=True)

        RouteVariantStop.objects.filter(route_variant_id=route_variant_pk).delete()

        corrected = []
        last_time = 0

        for idx, item in enumerate(serializer.validated_data):
            if idx == 0:
                t = 0
            else:
                t = item.get("time_from_start", last_time)

            corrected.append(
                RouteVariantStop(
                    route_variant_id=route_variant_pk,
                    stop_id=item["stop_id"],
                    time_from_start=t,
                )
            )
            last_time = t

        RouteVariantStop.objects.bulk_create(corrected)

        return Response(
            [
                {"stop_id": s.stop_id, "time_from_start": s.time_from_start}
                for s in corrected
            ],
            status=status.HTTP_200_OK,
        )
