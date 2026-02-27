from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_nested.routers import NestedDefaultRouter
from transport.views import *

router = DefaultRouter()
router.register("route", RouteViewSet, basename="route")
router.register("vehicle", VehicleViewSet, basename="vehicle")
router.register("stop", StopViewSet, basename="stop")
router.register("favourite_stop", FavouriteStopViewSet, basename="favourite-stop")
router.register(
    "favourite_connection", FavouriteConnectionViewSet, basename="favourite-connection"
)
router.register("announcement", PassengerAnnouncementViewSet, basename="announcement")

route_router = NestedDefaultRouter(router, "route", lookup="route")
route_router.register("route_variant", RouteVariantViewSet, basename="route-variant")

route_variant_router = NestedDefaultRouter(
    route_router, "route_variant", lookup="route_variant"
)
route_variant_router.register(
    "stop", RouteVariantStopViewSet, basename="route-variant-stop"
)
route_variant_router.register(
    "trip", RouteVariantTripViewSet, basename="route-variant-trip"
)

urlpatterns = [
    path("user/", CurrentUserView.as_view(), name="current-user"),
    path("user/admin/", UserListCreateView.as_view(), name="user-list-create"),
    path("register/", RegisterView.as_view(), name="register"),
    path(
        "route/<str:route_pk>/route_variant/<uuid:route_variant_pk>/trip_bulk/",
        TripBulkCreateView.as_view(),
    ),
    path("vehicle_available/", VehicleAvailableView.as_view()),
    path("stop_departures/", StopDeparturesView.as_view()),
    path("connection/", ConnectionSearchView.as_view()),
    path("", include(router.urls)),
    path("", include(route_router.urls)),
    path("", include(route_variant_router.urls)),
]
