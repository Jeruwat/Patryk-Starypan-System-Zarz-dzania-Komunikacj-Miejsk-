# System Zarządzania Taborem i Rozkładami Jazdy Komunikacji Miejskiej

System informatyczny wspomagający zarządzanie komunikacją miejską w zakresie planowania i organizacji ruchu pojazdów.

## Opis

Projekt obejmuje koncepcyjny model systemu umożliwiającego:
- Planowanie rozkładów jazdy i zarządzanie trasami przez planistów
- Przypisywanie pojazdów do kursów przez dyspozytorów
- Wyszukiwanie połączeń przez pasażerów z filtrowaniem według parametrów pojazdu
- Zarządzanie pracownikami i flotą przez administratora

## Funkcjonalności

### Portal Pasażerski
- Wyszukiwanie kursów między przystankami
- Przegląd najbliższych odjazdów
- Filtrowanie według parametrów pojazdu (niskopodłogowość, klimatyzacja, USB, automat biletowy)
- Zapisywanie ulubionych przystanków i połączeń
- Komunikaty o zmianach w kursowaniu

### Portal Planisty
- Tworzenie i zarządzanie liniami komunikacyjnymi
- Definiowanie wariantów tras
- Dodawanie i edycja przystanków
- Dodawanie kursów pojedynczo i hurtowo
- Tworzenie tymczasowych zmian w rozkładach
- Publikowanie komunikatów dla pasażerów

### Portal Dyspozytorski
- Przypisywanie pojazdów do kursów
- Przeglądanie i filtrowanie dostępnego taboru
- Wgląd w statystyki wykorzystania floty

### Panel Administratora
- Zarządzanie kontami pracowników
- Edycja ról i uprawnień
- Dodawanie i usuwanie pojazdów

## Architektura

System zbudowany w architekturze REST:
- Backend: Django + Django REST Framework
- Baza danych: PostgreSQL (znormalizowana do 3NF)
- Autentykacja: Auth0 + JWT
- Komunikacja: HTTP/REST API

## Model danych

Baza składa się z 13 głównych encji:
- Route - linia komunikacyjna
- RouteVariant - wariant trasy linii
- RouteVariantStop - przystanek na trasie z kolejnością i czasami
- Stop - przystanek z lokalizacją
- ScheduledTrip - zaplanowany kurs
- Vehicle - pojazd z parametrami technicznymi
- User - użytkownik z rolą
- FavouriteStop - ulubiony przystanek
- FavouriteConnection - ulubione połączenie
- PassengerAnnouncement - komunikat dla pasażerów

Kluczowe relacje:
- Route ma wiele RouteVariant (1:N)
- RouteVariant łączy się z Stop przez RouteVariantStop (N:M)
- RouteVariant ma wiele ScheduledTrip (1:N)
- Vehicle może być przypisany do wielu ScheduledTrip (1:N, opcjonalnie)

## Parametry skalowalne

System zaprojektowany do obsługi:
- 5-20 linii komunikacyjnych
- 100-400 przystanków
- 25-100 pojazdów
- 300-1200 kursów dziennie
- Minimum 100 równoczesnych użytkowników

## Technologie

- PostgreSQL - baza danych
- Django - framework webowy
- Django REST Framework - REST API
- Auth0 - autentykacja i autoryzacja
- JWT - tokeny uwierzytelniające

## Wymagania spełnione przez projekt

- Python 3.10+
- PostgreSQL 14+
- Wszystkie komponenty open-source z bezpłatną licencją komercyjną
- Responsywny design
- Automatyczna aktualizacja danych w czasie rzeczywistym
