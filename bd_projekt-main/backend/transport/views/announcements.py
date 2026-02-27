# transport/views/announcements.py
from django.utils import timezone
from rest_framework.viewsets import ModelViewSet
from transport.models import PassengerAnnouncement
from transport.permissions import HasPermission
from transport.serializers import PassengerAnnouncementSerializer


class PassengerAnnouncementViewSet(ModelViewSet):
    queryset = PassengerAnnouncement.objects.filter(
        end_day__gte=timezone.now().date()
    ).order_by("start_day")
    serializer_class = PassengerAnnouncementSerializer
    permission_classes = [HasPermission]

    def get_permissions(self):
        if self.action in ["create", "destroy"]:
            self.permission_classes[0].allowed = ["P", "A"]
        else:
            self.permission_classes[0].allowed = ["P", "A", "D", "U"]
        return super().get_permissions()
