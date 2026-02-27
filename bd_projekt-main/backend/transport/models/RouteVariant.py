import uuid

from django.db import models


class RouteVariant(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    route = models.ForeignKey("transport.Route", on_delete=models.CASCADE)
    name = models.CharField(max_length=255)
    base_route_variant = models.ForeignKey(
        "self", null=True, blank=True, on_delete=models.CASCADE
    )
    start_day = models.DateField(null=True, blank=True)
    end_day = models.DateField(null=True, blank=True)
