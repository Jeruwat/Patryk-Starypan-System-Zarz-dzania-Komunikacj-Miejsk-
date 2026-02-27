import uuid

from django.db import models


class FavouriteStop(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey("transport.User", on_delete=models.CASCADE)
    stop = models.ForeignKey("transport.Stop", on_delete=models.CASCADE)
