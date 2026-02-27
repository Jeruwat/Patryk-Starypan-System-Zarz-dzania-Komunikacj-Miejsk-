from django.db import models


class Stop(models.Model):
    id = models.AutoField(primary_key=True)
    name = models.CharField(max_length=255, unique=True)
    b_bus = models.BooleanField()
    b_tram = models.BooleanField()
    latitude = models.FloatField()
    longitude = models.FloatField()
