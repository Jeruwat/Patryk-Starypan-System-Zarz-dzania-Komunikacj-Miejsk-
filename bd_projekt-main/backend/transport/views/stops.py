from django.contrib.postgres.search import TrigramSimilarity
from django.db.models import BooleanField, Case, IntegerField, Value, When
from django.db.models.functions import Coalesce
from rest_framework.viewsets import ModelViewSet
from transport.models import FavouriteStop, Stop
from transport.permissions import HasPermission
from transport.serializers import StopSerializer


class StopViewSet(ModelViewSet):
    serializer_class = StopSerializer
    queryset = Stop.objects.all()

    def get_permissions(self):
        if self.action in ["create", "destroy"]:
            self.permission_classes = [HasPermission]
            self.permission_classes[0].allowed = ["P", "A"]
        return super().get_permissions()

    def get_queryset(self):
        qs = Stop.objects.all()

        query = self.request.query_params.get("q")
        user = self.request.user if self.request.user.is_authenticated else None

        if query:
            qs = qs.annotate(similarity=TrigramSimilarity("name", query)).filter(
                similarity__gt=0.1
            )  # odcina kompletnie nietrafione

        if user:
            fav_ids = FavouriteStop.objects.filter(user=user).values_list(
                "stop_id", flat=True
            )

            qs = qs.annotate(
                is_favourite=Case(
                    When(id__in=fav_ids, then=Value(1)),
                    default=Value(0),
                    output_field=IntegerField(),
                )
            )
        else:
            qs = qs.annotate(is_favourite=Value(0, output_field=IntegerField()))

        if query:
            qs = qs.order_by("-is_favourite", "-similarity", "name",)
        else:
            qs = qs.order_by("-is_favourite", "name",)

        return qs
