import uuid

from django.db import models


class FavouriteConnection(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey("transport.User", on_delete=models.CASCADE)
    start_stop = models.ForeignKey(
        "transport.Stop", related_name="fav_connection_starts", on_delete=models.CASCADE
    )
    end_stop = models.ForeignKey(
        "transport.Stop", related_name="fav_connection_ends", on_delete=models.CASCADE
    )
