from django.contrib.postgres.operations import TrigramExtension
from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        (
            "transport",
            "0006_rename_time_to_next_routevariantstop_time_from_start_and_more",
        ),
    ]

    operations = [
        TrigramExtension(),
    ]
