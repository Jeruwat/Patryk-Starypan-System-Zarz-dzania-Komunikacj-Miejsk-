import uuid

from django.db import models


class RouteVariantStop(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    route_variant = models.ForeignKey(
        "transport.RouteVariant", on_delete=models.CASCADE
    )
    stop = models.ForeignKey("transport.Stop", on_delete=models.CASCADE)
    time_from_start = models.SmallIntegerField(null=True, blank=True)
