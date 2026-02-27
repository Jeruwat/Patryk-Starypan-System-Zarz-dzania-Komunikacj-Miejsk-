# transport/views/trip_bulk.py
from datetime import datetime, timedelta

from rest_framework.response import Response
from rest_framework.views import APIView
from transport.models import ScheduledTrip
from transport.permissions import HasPermission


class TripBulkCreateView(APIView):
    permission_classes = [HasPermission]

    def post(self, request, route_pk=None, route_variant_pk=None):
        self.permission_classes[0].allowed = ["P", "A"]

        start = datetime.strptime(request.data["start"], "%H:%M")
        end = datetime.strptime(request.data["end"], "%H:%M")
        interval = int(request.data["interval"])

        trips = []
        t = start
        while t <= end:
            trips.append(
                ScheduledTrip(
                    route_variant_id=route_variant_pk, time=t.time(), vehicle=None,
                )
            )
            t += timedelta(minutes=interval)

        ScheduledTrip.objects.bulk_create(trips)
        return Response({"created": len(trips)})
