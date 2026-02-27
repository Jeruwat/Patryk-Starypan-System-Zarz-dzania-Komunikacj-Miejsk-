from django.db import models


class Route(models.Model):
    TYPE_CHOICES = [
        ("B", "Bus"),
        ("T", "Tram"),
    ]
    id = models.CharField(primary_key=True, max_length=16)
    type = models.CharField(max_length=1, choices=TYPE_CHOICES, default="B")
