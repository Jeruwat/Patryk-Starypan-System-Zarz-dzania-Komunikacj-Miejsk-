from rest_framework import status
from rest_framework.response import Response
from rest_framework.viewsets import ViewSet
from transport.models import FavouriteStop
from transport.serializers import FavouriteStopSerializer


class FavouriteStopViewSet(ViewSet):
    def list(self, request):
        qs = FavouriteStop.objects.filter(user=request.user)
        return Response(FavouriteStopSerializer(qs, many=True).data)

    def create(self, request):
        serializer = FavouriteStopSerializer(
            data={**request.data, "user": request.user.id}
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def destroy(self, request, pk=None):
        FavouriteStop.objects.filter(pk=pk, user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
