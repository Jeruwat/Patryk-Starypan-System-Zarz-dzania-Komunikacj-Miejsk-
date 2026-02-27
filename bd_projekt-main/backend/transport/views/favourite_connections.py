from rest_framework import status
from rest_framework.response import Response
from rest_framework.viewsets import ViewSet
from transport.models import FavouriteConnection
from transport.serializers import FavouriteConnectionSerializer


class FavouriteConnectionViewSet(ViewSet):
    def list(self, request):
        qs = FavouriteConnection.objects.filter(user=request.user)
        return Response(FavouriteConnectionSerializer(qs, many=True).data)

    def create(self, request):
        serializer = FavouriteConnectionSerializer(
            data={**request.data, "user": request.user.id}
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def destroy(self, request, pk=None):
        FavouriteConnection.objects.filter(pk=pk, user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
