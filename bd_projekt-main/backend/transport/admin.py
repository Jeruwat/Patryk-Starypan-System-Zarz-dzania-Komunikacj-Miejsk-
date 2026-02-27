from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin

from .models import (
    FavouriteConnection,
    FavouriteStop,
    PassengerAnnouncement,
    Route,
    RouteVariant,
    RouteVariantStop,
    ScheduledTrip,
    Stop,
    User,
    Vehicle,
)


@admin.register(User)
class UserAdmin(DjangoUserAdmin):
    model = User
    list_display = ("email", "permission", "b_active", "b_registered", "is_staff")
    list_filter = ("permission", "b_active", "b_registered", "is_staff")
    ordering = ("email",)
    search_fields = ("email", "name", "auth0_id")

    fieldsets = (
        (None, {"fields": ("email", "password")}),
        ("Personal info", {"fields": ("name", "auth0_id")}),
        ("Status", {"fields": ("permission", "b_active", "b_registered")}),
        (
            "Permissions",
            {"fields": ("is_staff", "is_superuser", "groups", "user_permissions")},
        ),
    )


@admin.register(Stop)
class StopAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "b_bus", "b_tram")
    list_filter = ("b_bus", "b_tram")
    search_fields = ("name",)


@admin.register(Route)
class RouteAdmin(admin.ModelAdmin):
    list_display = ("id",)
    search_fields = ("id",)


@admin.register(RouteVariant)
class RouteVariantAdmin(admin.ModelAdmin):
    list_display = ("name", "id", "route", "start_day", "end_day", "base_route_variant")
    list_filter = ("route",)
    search_fields = ("name",)


@admin.register(RouteVariantStop)
class RouteVariantStopAdmin(admin.ModelAdmin):
    list_display = ("route_variant", "stop", "time_from_start")
    list_filter = ("route_variant",)
    ordering = ("route_variant", "time_from_start")


@admin.register(Vehicle)
class VehicleAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "type",
        "vehicle_model",
        "engine_type",
        "passenger_capacity",
        "b_low_floor",
    )
    list_filter = ("type", "engine_type", "b_low_floor", "b_air_conditioning")
    search_fields = ("id", "vehicle_model")


@admin.register(ScheduledTrip)
class ScheduledTripAdmin(admin.ModelAdmin):
    list_display = ("route_variant", "time", "vehicle")
    list_filter = ("route_variant",)
    ordering = ("time",)


@admin.register(PassengerAnnouncement)
class PassengerAnnouncementAdmin(admin.ModelAdmin):
    list_display = ("title", "start_day", "end_day")
    list_filter = ("start_day", "end_day")
    search_fields = ("title", "text")
    filter_horizontal = ("routes",)


@admin.register(FavouriteStop)
class FavouriteStopAdmin(admin.ModelAdmin):
    list_display = ("user", "stop")
    list_filter = ("user",)


@admin.register(FavouriteConnection)
class FavouriteConnectionAdmin(admin.ModelAdmin):
    list_display = ("user", "start_stop", "end_stop")
    list_filter = ("user",)
