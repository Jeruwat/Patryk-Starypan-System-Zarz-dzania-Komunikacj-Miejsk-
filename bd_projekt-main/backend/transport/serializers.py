from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import (
    FavouriteConnection,
    FavouriteStop,
    PassengerAnnouncement,
    Route,
    RouteVariant,
    RouteVariantStop,
    ScheduledTrip,
    Stop,
    Vehicle,
)

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "permission",
            "auth0_id",
            "name",
            "b_active",
            "created_at",
            "b_registered",
        )


class StopSerializer(serializers.ModelSerializer):
    class Meta:
        model = Stop
        fields = "__all__"


class RouteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Route
        fields = "__all__"


class RouteVariantSerializer(serializers.ModelSerializer):
    class Meta:
        model = RouteVariant
        fields = "__all__"


class RouteVariantStopSerializer(serializers.ModelSerializer):
    class Meta:
        model = RouteVariantStop
        fields = "__all__"


class RouteVariantStopInputSerializer(serializers.Serializer):
    stop_id = serializers.IntegerField()
    time_from_start = serializers.IntegerField(required=False)


class RouteVariantStopListSerializer(serializers.ModelSerializer):
    stop = StopSerializer(read_only=True)

    class Meta:
        model = RouteVariantStop
        fields = ["stop", "time_from_start"]


class VehicleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Vehicle
        fields = "__all__"


class ScheduledTripSerializer(serializers.ModelSerializer):
    class Meta:
        model = ScheduledTrip
        fields = ["id", "time", "vehicle"]
        read_only_fields = ["vehicle"]


class PassengerAnnouncementSerializer(serializers.ModelSerializer):
    routes = serializers.PrimaryKeyRelatedField(many=True, queryset=Route.objects.all())

    class Meta:
        model = PassengerAnnouncement
        fields = "__all__"


class FavouriteStopSerializer(serializers.ModelSerializer):
    class Meta:
        model = FavouriteStop
        fields = "__all__"


class FavouriteConnectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = FavouriteConnection
        fields = "__all__"
