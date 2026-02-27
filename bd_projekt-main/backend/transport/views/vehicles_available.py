from datetime import datetime, timedelta

import django_filters
from rest_framework.response import Response
from rest_framework.views import APIView
from transport.models import RouteVariantStop, ScheduledTrip, Vehicle
from transport.serializers import VehicleSerializer


class VehicleAvailabilityFilter(django_filters.FilterSet):
    id = django_filters.CharFilter(field_name="id", lookup_expr="iexact")
    type = django_filters.CharFilter(field_name="type")
    vehicle_model = django_filters.CharFilter(
        field_name="vehicle_model", lookup_expr="icontains"
    )
    engine_type = django_filters.CharFilter(field_name="engine_type")
    passenger_capacity = django_filters.NumberFilter(
        field_name="passenger_capacity", lookup_expr="gte"
    )
    sections_count = django_filters.NumberFilter(
        field_name="sections_count", lookup_expr="gte"
    )

    b_low_floor = django_filters.BooleanFilter()
    b_air_conditioning = django_filters.BooleanFilter()
    b_usb_charging = django_filters.BooleanFilter()
    b_cash_ticket_machine = django_filters.BooleanFilter()
    b_contactless_ticket_machine = django_filters.BooleanFilter()

    class Meta:
        model = Vehicle
        fields = [
            "id",
            "type",
            "vehicle_model",
            "engine_type",
            "passenger_capacity",
            "sections_count",
            "b_low_floor",
            "b_air_conditioning",
            "b_usb_charging",
            "b_cash_ticket_machine",
            "b_contactless_ticket_machine",
        ]


class VehicleAvailableView(APIView):
    def get(self, request):
        time_param = request.query_params.get("time")
        if not time_param:
            return Response({"detail": "time is required"}, status=400)

        time = datetime.strptime(time_param, "%H:%M").time()

        # 🔥 filtrowanie POJAZDÓW
        vehicles_qs = VehicleAvailabilityFilter(
            request.GET, queryset=Vehicle.objects.all(),
        ).qs

        available = []

        for v in vehicles_qs:
            last = (
                ScheduledTrip.objects.filter(vehicle=v, time__lt=time)
                .order_by("-time")
                .first()
            )
            if not last:
                available.append(v)
                continue

            max_time = (
                RouteVariantStop.objects.filter(route_variant=last.route_variant)
                .order_by("-time_from_start")
                .first()
                .time_from_start
            )

            end = (
                datetime.combine(datetime.today(), last.time)
                + timedelta(minutes=max_time + 15)
            ).time()

            if end <= time:
                available.append(v)

        return Response(VehicleSerializer(available, many=True).data)
