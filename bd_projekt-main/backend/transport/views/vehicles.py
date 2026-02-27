from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import OrderingFilter
from rest_framework.viewsets import ModelViewSet
from transport.models import Vehicle
from transport.permissions import HasPermission
from transport.serializers import VehicleSerializer


class VehicleViewSet(ModelViewSet):
    queryset = Vehicle.objects.all()
    serializer_class = VehicleSerializer
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_fields = "__all__"
    ordering_fields = "__all__"

    def get_permissions(self):
        if self.action == "list":
            self.permission_classes = [HasPermission]
            self.permission_classes[0].allowed = ["P", "A", "D"]
        else:
            self.permission_classes = [HasPermission]
            self.permission_classes[0].allowed = ["A"]
        return super().get_permissions()
