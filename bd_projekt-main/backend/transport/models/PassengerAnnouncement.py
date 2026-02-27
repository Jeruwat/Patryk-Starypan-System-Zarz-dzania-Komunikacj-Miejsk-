import uuid

from django.db import models


class PassengerAnnouncement(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    start_day = models.DateField()
    end_day = models.DateField()
    title = models.CharField(max_length=255)
    text = models.TextField(null=True, blank=True)
    routes = models.ManyToManyField("transport.Route", related_name="announcements")
