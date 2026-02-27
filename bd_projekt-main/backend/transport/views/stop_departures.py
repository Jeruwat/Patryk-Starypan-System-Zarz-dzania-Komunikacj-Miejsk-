# transport/views/stop_departures.py
from datetime import datetime, timedelta

import django_filters
from rest_framework.response import Response
from rest_framework.views import APIView
from transport.models import RouteVariantStop, ScheduledTrip
from transport.serializers import VehicleSerializer


class StopDepartureVehicleFilter(django_filters.FilterSet):
    type = django_filters.CharFilter(field_name="vehicle__type")
    b_low_floor = django_filters.BooleanFilter(field_name="vehicle__b_low_floor")
    b_air_conditioning = django_filters.BooleanFilter(
        field_name="vehicle__b_air_conditioning"
    )
    b_usb_charging = django_filters.BooleanFilter(field_name="vehicle__b_usb_charging")
    b_cash_ticket_machine = django_filters.BooleanFilter(
        field_name="vehicle__b_cash_ticket_machine"
    )
    b_contactless_ticket_machine = django_filters.BooleanFilter(
        field_name="vehicle__b_contactless_ticket_machine"
    )

    class Meta:
        model = ScheduledTrip
        fields = [
            "vehicle__type",
            "vehicle__b_low_floor",
            "vehicle__b_air_conditioning",
            "vehicle__b_usb_charging",
            "vehicle__b_cash_ticket_machine",
            "vehicle__b_contactless_ticket_machine",
        ]


class StopDeparturesView(APIView):
    filterset_class = StopDepartureVehicleFilter

    def get(self, request):
        stop_id = request.query_params.get("stop_id")
        if not stop_id:
            return Response({"detail": "stop_id is required"}, status=400,)

        rvs_qs = RouteVariantStop.objects.filter(stop_id=stop_id).select_related(
            "route_variant"
        )

        result = []

        now = datetime.now()
        end_window = now + timedelta(hours=24)

        for rvs in rvs_qs:
            trips_qs = ScheduledTrip.objects.filter(
                route_variant=rvs.route_variant, vehicle__isnull=False,
            ).select_related("vehicle")

            trips_qs = StopDepartureVehicleFilter(request.GET, queryset=trips_qs).qs

            for t in trips_qs:
                departure_dt = datetime.combine(now.date(), t.time) + timedelta(
                    minutes=rvs.time_from_start
                )

                if departure_dt < now:
                    departure_dt += timedelta(days=1)

                if not (now <= departure_dt <= end_window):
                    continue

                result.append(
                    {
                        "departure_datetime": departure_dt,
                        "departure_time": departure_dt.time(),
                        "line": rvs.route_variant.route_id,
                        "variant": {
                            "id": rvs.route_variant.id,
                            "name": rvs.route_variant.name,
                        },
                        "vehicle": VehicleSerializer(t.vehicle).data,
                    }
                )

        result.sort(key=lambda x: x["departure_datetime"])
        result = result[:100]

        # opcjonalnie: usuwamy pole pomocnicze
        for r in result:
            r.pop("departure_datetime", None)

        return Response(result)
