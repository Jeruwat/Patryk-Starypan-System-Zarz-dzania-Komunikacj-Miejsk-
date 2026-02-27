# transport/views/route_variant_trips.py
from datetime import datetime, timedelta

from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet
from transport.models import RouteVariantStop, ScheduledTrip, Vehicle
from transport.permissions import HasPermission
from transport.serializers import ScheduledTripSerializer


class RouteVariantTripViewSet(ModelViewSet):
    serializer_class = ScheduledTripSerializer
    permission_classes = [HasPermission]

    def get_queryset(self):
        return ScheduledTrip.objects.filter(
            route_variant_id=self.kwargs["route_variant_pk"]
        ).order_by("time")

    def get_permissions(self):
        if self.action in ["create", "destroy"]:
            self.permission_classes[0].allowed = ["P", "A"]
        else:
            self.permission_classes[0].allowed = ["P", "A", "D", "U"]
        return super().get_permissions()

    def perform_create(self, serializer):
        serializer.save(
            route_variant_id=self.kwargs["route_variant_pk"], vehicle=None,
        )

    @action(detail=True, methods=["post"])
    def assign_vehicle(self, request, pk=None, route_variant_pk=None, route_pk=None):
        self.permission_classes[0].allowed = ["D", "A"]

        trip = self.get_object()
        vehicle_id = request.data.get("vehicle_id")

        if vehicle_id in (None, "", "null"):
            trip.vehicle = None
            trip.save(update_fields=["vehicle"])
            return Response(self.get_serializer(trip).data)

        vehicle = Vehicle.objects.get(pk=vehicle_id)

        max_time = (
            RouteVariantStop.objects.filter(route_variant_id=trip.route_variant_id)
            .order_by("-time_from_start")
            .first()
            .time_from_start
        )

        prev_trip = (
            ScheduledTrip.objects.filter(vehicle=vehicle, time__lt=trip.time)
            .order_by("-time")
            .first()
        )

        if prev_trip:
            prev_end = (
                datetime.combine(datetime.today(), prev_trip.time)
                + timedelta(minutes=max_time + 15)
            ).time()

            if prev_end > trip.time:
                return Response({"detail": "Vehicle not available"}, status=409,)

        trip.vehicle = vehicle
        trip.save(update_fields=["vehicle"])
        return Response(self.get_serializer(trip).data)
