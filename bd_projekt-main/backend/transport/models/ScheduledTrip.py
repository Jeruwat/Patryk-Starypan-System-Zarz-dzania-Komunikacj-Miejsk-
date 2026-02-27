import uuid

from django.db import models


class ScheduledTrip(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    route_variant = models.ForeignKey(
        "transport.RouteVariant", on_delete=models.CASCADE
    )
    time = models.TimeField()
    vehicle = models.ForeignKey(
        "transport.Vehicle", null=True, blank=True, on_delete=models.SET_NULL
    )
