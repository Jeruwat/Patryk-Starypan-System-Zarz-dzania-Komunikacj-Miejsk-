from django.db import models


class Vehicle(models.Model):
    TYPE_CHOICES = [
        ("B", "Bus"),
        ("T", "Tram"),
    ]

    ENGINE_CHOICES = [
        ("D", "Diesel"),
        ("H", "Hybrid"),
        ("E", "Electric"),
        ("L", "Lng"),
        ("Y", "Hydrogen"),
    ]

    id = models.CharField(primary_key=True, max_length=16)
    type = models.CharField(max_length=1, choices=TYPE_CHOICES)
    vehicle_model = models.CharField(max_length=255)
    engine_type = models.CharField(max_length=1, choices=ENGINE_CHOICES)
    passenger_capacity = models.IntegerField()
    sections_count = models.SmallIntegerField()
    b_low_floor = models.BooleanField()
    b_air_conditioning = models.BooleanField()
    b_usb_charging = models.BooleanField()
    b_cash_ticket_machine = models.BooleanField()
    b_contactless_ticket_machine = models.BooleanField()
