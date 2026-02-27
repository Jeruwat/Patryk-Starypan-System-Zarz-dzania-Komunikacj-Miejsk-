from collections import defaultdict
from datetime import date, datetime, timedelta
from operator import itemgetter

from django.db.models import F, Prefetch, Q
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from transport.models import RouteVariant, RouteVariantStop, ScheduledTrip, Stop
from transport.serializers import VehicleSerializer


class ConnectionSearchView(APIView):
    def get(self, request):
        # 1. Pobieranie parametrów
        try:
            start_stop_id = int(request.query_params.get("start_stop"))
            end_stop_id = int(request.query_params.get("end_stop"))
        except (TypeError, ValueError):
            return Response(
                {
                    "error": "start_stop and end_stop parameters are required and must be integers."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Opcjonalne filtrowanie po typie pojazdu (np. ?vehicle_type=B&vehicle_type=T)
        vehicle_types = request.query_params.getlist("vehicle_type")

        # Ustalmy dzień odniesienia (dzisiaj), żeby operować na datetime
        base_date = date.today()

        # Pomocnicza funkcja do budowania query dla Tripów
        def get_trip_filter():
            q = Q(
                vehicle__isnull=False
            )  # Tylko istniejące kursy z przypisanym pojazdem
            if vehicle_types:
                q &= Q(vehicle__type__in=vehicle_types)
            return q

        # --- KROK 1: Pobranie wariantów tras ---

        # Pobieramy wszystkie wystąpienia przystanku startowego i końcowego w wariantach
        # select_related przyspieszy dostęp do route_variant
        start_rvs_qs = RouteVariantStop.objects.filter(
            stop_id=start_stop_id
        ).select_related("route_variant")
        end_rvs_qs = RouteVariantStop.objects.filter(
            stop_id=end_stop_id
        ).select_related("route_variant")

        # Mapy: variant_id -> obiekt RouteVariantStop
        start_rvs_map = {rvs.route_variant_id: rvs for rvs in start_rvs_qs}
        end_rvs_map = {rvs.route_variant_id: rvs for rvs in end_rvs_qs}

        start_variant_ids = set(start_rvs_map.keys())
        end_variant_ids = set(end_rvs_map.keys())

        all_connections = []

        # --- KROK 2: Połączenia BEZPOŚREDNIE ---

        # Część wspólna wariantów
        direct_variant_ids = start_variant_ids.intersection(end_variant_ids)

        for vid in direct_variant_ids:
            start_node = start_rvs_map[vid]
            end_node = end_rvs_map[vid]

            # Sprawdzamy kierunek (start musi być wcześniej niż koniec)
            if start_node.time_from_start >= end_node.time_from_start:
                continue

            # Pobieramy kursy (Trips)
            trips = ScheduledTrip.objects.filter(
                get_trip_filter(), route_variant_id=vid
            ).select_related("vehicle")

            for trip in trips:
                # Obliczamy czasy
                trip_start_dt = datetime.combine(base_date, trip.time)
                departure_dt = trip_start_dt + timedelta(
                    minutes=start_node.time_from_start
                )
                arrival_dt = trip_start_dt + timedelta(minutes=end_node.time_from_start)

                all_connections.append(
                    {
                        "start_time": departure_dt,
                        "end_time": arrival_dt,
                        "sub_trips": [
                            {
                                "start_stop": start_stop_id,
                                "end_stop": end_stop_id,
                                "start_time": departure_dt,
                                "end_time": arrival_dt,
                                "line_name": trip.route_variant.route.id,  # Zakładam, że relacja w modelu pozwala na dostęp
                                "vehicle": VehicleSerializer(trip.vehicle).data,
                            }
                        ],
                    }
                )

        # --- KROK 3: Połączenia z PRZESIADKĄ (1 przesiadka) ---

        # Warianty, które wychodzą ze startu, ale nie docierają bezpośrednio do celu
        possible_first_leg_variants = start_variant_ids - direct_variant_ids
        # Warianty, które wchodzą do celu, ale nie pochodzą bezpośrednio ze startu
        possible_second_leg_variants = end_variant_ids - direct_variant_ids

        if possible_first_leg_variants and possible_second_leg_variants:
            # 3a. Znajdź przystanki przesiadkowe (Cross Stops)

            # Pobierz wszystkie przystanki dla wariantów z pierwszej grupy (po przystanku startowym)
            # To może być ciężkie zapytanie, więc optymalizujemy: pobieramy tylko ID wariantów i przystanków
            first_leg_stops = RouteVariantStop.objects.filter(
                route_variant_id__in=possible_first_leg_variants,
                time_from_start__gt=0,  # Uproszczenie, dokładniejsze filtrowanie poniżej
            ).values("route_variant_id", "stop_id", "time_from_start")

            # Grupujemy: stop_id -> lista (variant_id, time_from_start)
            stops_on_first_leg = defaultdict(list)
            for item in first_leg_stops:
                # Ważne: Musi być PO przystanku startowym w tym konkretnym wariancie
                start_node_time = start_rvs_map[
                    item["route_variant_id"]
                ].time_from_start
                if item["time_from_start"] > start_node_time:
                    stops_on_first_leg[item["stop_id"]].append(item)

            # Analogicznie dla drugiej nogi (PRZED przystankiem końcowym)
            second_leg_stops = RouteVariantStop.objects.filter(
                route_variant_id__in=possible_second_leg_variants
            ).values("route_variant_id", "stop_id", "time_from_start")

            stops_on_second_leg = defaultdict(list)
            for item in second_leg_stops:
                end_node_time = end_rvs_map[item["route_variant_id"]].time_from_start
                if item["time_from_start"] < end_node_time:
                    stops_on_second_leg[item["stop_id"]].append(item)

            # Znajdź przecięcie (wspólne ID przystanków)
            common_stops = set(stops_on_first_leg.keys()).intersection(
                set(stops_on_second_leg.keys())
            )

            # Żeby nie robić miliona zapytań do bazy w pętli, pobierzmy wszystkie potencjalne Trips na raz
            # Pobieramy ID wszystkich wariantów biorących udział w przesiadkach
            relevant_variant_ids = possible_first_leg_variants.union(
                possible_second_leg_variants
            )

            all_relevant_trips = ScheduledTrip.objects.filter(
                get_trip_filter(), route_variant_id__in=relevant_variant_ids
            ).select_related(
                "vehicle", "route_variant__route"
            )  # route potrzebne do nazwy linii

            # Grupujemy tripy po variant_id
            trips_by_variant = defaultdict(list)
            for trip in all_relevant_trips:
                trips_by_variant[trip.route_variant_id].append(trip)

            # Sortujemy tripy w grupach po czasie (ważne do szukania "następnego")
            for vid in trips_by_variant:
                trips_by_variant[vid].sort(key=lambda x: x.time)

            # 3b. Iteracja po punktach przesiadkowych
            for transfer_stop_id in common_stops:

                # Lista opcji dojazdu do przesiadki
                legs1 = []
                for rvs_info in stops_on_first_leg[transfer_stop_id]:
                    vid = rvs_info["route_variant_id"]
                    start_node = start_rvs_map[vid]
                    transfer_node_time = rvs_info["time_from_start"]

                    for trip in trips_by_variant[vid]:
                        trip_start_dt = datetime.combine(base_date, trip.time)
                        dep_dt = trip_start_dt + timedelta(
                            minutes=start_node.time_from_start
                        )
                        arr_dt = trip_start_dt + timedelta(minutes=transfer_node_time)

                        legs1.append(
                            {
                                "departure": dep_dt,
                                "arrival": arr_dt,
                                "trip": trip,
                                "stop_id": transfer_stop_id,
                            }
                        )

                # Lista opcji odjazdu z przesiadki
                legs2 = []
                for rvs_info in stops_on_second_leg[transfer_stop_id]:
                    vid = rvs_info["route_variant_id"]
                    end_node = end_rvs_map[vid]
                    transfer_node_time = rvs_info["time_from_start"]

                    for trip in trips_by_variant[vid]:
                        trip_start_dt = datetime.combine(base_date, trip.time)
                        dep_dt = trip_start_dt + timedelta(minutes=transfer_node_time)
                        arr_dt = trip_start_dt + timedelta(
                            minutes=end_node.time_from_start
                        )

                        legs2.append(
                            {"departure": dep_dt, "arrival": arr_dt, "trip": trip}
                        )

                # Sortujemy drugie nogi po czasie odjazdu, żeby łatwo znaleźć "najbliższy"
                legs2.sort(key=itemgetter("departure"))

                # Łączenie w pary (Algorytm: dla każdego dojazdu weź NASTĘPNY możliwy odjazd)
                for leg1 in legs1:
                    # Szukamy pierwszego leg2, który odjeżdża >= leg1.arrival
                    # (Można tu dodać min. czas na przesiadkę np. + 2 minuty)
                    valid_leg2 = next(
                        (l2 for l2 in legs2 if l2["departure"] >= leg1["arrival"]), None
                    )

                    if valid_leg2:
                        all_connections.append(
                            {
                                "start_time": leg1["departure"],
                                "end_time": valid_leg2["arrival"],
                                "sub_trips": [
                                    {
                                        "start_stop": start_stop_id,
                                        "end_stop": transfer_stop_id,
                                        "start_time": leg1["departure"],
                                        "end_time": leg1["arrival"],
                                        "line_name": leg1[
                                            "trip"
                                        ].route_variant.route.id,
                                        "vehicle": VehicleSerializer(
                                            leg1["trip"].vehicle
                                        ).data,
                                    },
                                    {
                                        "start_stop": transfer_stop_id,
                                        "end_stop": end_stop_id,
                                        "start_time": valid_leg2["departure"],
                                        "end_time": valid_leg2["arrival"],
                                        "line_name": valid_leg2[
                                            "trip"
                                        ].route_variant.route.id,
                                        "vehicle": VehicleSerializer(
                                            valid_leg2["trip"].vehicle
                                        ).data,
                                    },
                                ],
                            }
                        )

        # --- KROK 4: Filtrowanie ("Pruning") ---
        # "sprawdzamy, czy nie występują żadne przejazdy, które otaczają swoim całkowitym czasem inny przejazd"
        # start_time_A < start_time_B && end_time_A > end_time_B -> A do usunięcia

        # Najpierw sortujemy po start_time rosnąco, a przy równych czasach po end_time rosnąco
        all_connections.sort(key=lambda x: (x["start_time"], x["end_time"]))

        filtered_connections = []

        # Algorytm filtrowania:
        # Ponieważ posortowaliśmy po czasie startu, wystarczy iterować i sprawdzać,
        # czy bieżący element nie jest "gorszy" od innych.
        # Jednak pełne sprawdzenie "każdy z każdym" to O(N^2).
        # Przy posortowanej liście: jeśli start_time rośnie, to szukamy tylko takich,
        # które kończą się SZYBCIEJ niż te, które zaczęły się wcześniej.

        # Prostsze podejście O(N^2) (bezpieczniejsze dla logiki "otaczania"):
        indices_to_remove = set()
        for i, conn_a in enumerate(all_connections):
            for j, conn_b in enumerate(all_connections):
                if i == j:
                    continue

                # Jeśli A otacza B (A zaczyna wcześniej/tak samo i kończy później/tak samo)
                # I nie są identyczne (żeby nie usunąć duplikatów samej ze sobą, choć set indeksów to załatwia)
                # Warunek ścisły: A jest gorsze od B
                if (
                    conn_a["start_time"] <= conn_b["start_time"]
                    and conn_a["end_time"] >= conn_b["end_time"]
                ):

                    # Jeśli czasy są identyczne, usuń jeden (np. ten z wyższym indeksem lub mniejszą ilością przesiadek)
                    if (
                        conn_a["start_time"] == conn_b["start_time"]
                        and conn_a["end_time"] == conn_b["end_time"]
                    ):
                        # Preferuj mniej przesiadek
                        if len(conn_a["sub_trips"]) > len(conn_b["sub_trips"]):
                            indices_to_remove.add(i)
                        elif len(conn_a["sub_trips"]) < len(conn_b["sub_trips"]):
                            # A jest lepsze (mniej przesiadek), B zostanie usunięte w swojej iteracji
                            pass
                        else:
                            # Identyczne czasy i liczba przesiadek -> usuń duplikat (np. jeśli i < j usuń j)
                            if i < j:
                                indices_to_remove.add(j)
                    else:
                        # A jest zdecydowanie "szersze" czasowo -> A jest gorsze
                        indices_to_remove.add(i)

        final_result = [
            c for idx, c in enumerate(all_connections) if idx not in indices_to_remove
        ]

        # Sortowanie końcowe dla czytelności JSONa
        final_result.sort(key=itemgetter("start_time"))

        return Response(final_result)
