import React, { useEffect, useState } from 'react';
import { Form, ListGroup, Card, Row, Col, Badge, InputGroup } from 'react-bootstrap';
import { useAuth0 } from '@auth0/auth0-react';
import { FaSearch, FaHeart, FaRegHeart, FaBus, FaTrain, FaWheelchair, FaSnowflake, FaBolt, FaMoneyBillWave } from 'react-icons/fa';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import type {Stop, Departure} from '../types';
import L from 'leaflet'; // Import needed for Icon fix in previous file (ensure it's global or repeated)

// Fix ikon (jeśli nie działa globalnie, powtórz ten blok z poprzedniego pliku tutaj)

const StopSearchPage: React.FC = () => {
  const { getAccessTokenSilently, isAuthenticated } = useAuth0();

  // Dane
  const [allStops, setAllStops] = useState<Stop[]>([]); // Do mapy
  const [searchResults, setSearchResults] = useState<Stop[]>([]); // Do listy
  const [favorites, setFavorites] = useState<Record<number, string>>({}); // StopID -> FavID
  const [departures, setDepartures] = useState<Departure[]>([]);

  // Stan UI
  const [query, setQuery] = useState('');
  const [selectedStop, setSelectedStop] = useState<Stop | null>(null);
  const [filters, setFilters] = useState({
      lowFloor: false, ac: false, usb: false, ticket: false
  });

  const apiUrl = import.meta.env.VITE_API_URL;

  // 1. Inicjalizacja: Pobierz wszystkie przystanki (do mapy) i ulubione
  useEffect(() => {
    const init = async () => {
        try {
            // Publiczne
            const resStops = await fetch(`${apiUrl}/api/stop/`); // Bez query = wszystkie
            const stopsData = await resStops.json();
            setAllStops(stopsData);
            setSearchResults(stopsData.slice(0, 5)); // Pokaż 5 pierwszych na start

            // Zalogowany user: pobierz ulubione
            if (isAuthenticated) {
                const token = await getAccessTokenSilently();
                const resFav = await fetch(`${apiUrl}/api/favourite_stop/`, { headers: { Authorization: `Bearer ${token}` }});
                const favData = await resFav.json();
                // Mapuj tablicę na obiekt dla szybkiego dostępu { stop_id: fav_id }
                const favMap: Record<number, string> = {};
                favData.forEach((f: any) => { favMap[f.stop] = f.id; });
                setFavorites(favMap);
            }
        } catch (e) { console.error(e); }
    };
    init();
  }, [isAuthenticated]);

  // 2. Szukanie przystanków (dynamiczne)
  useEffect(() => {
      if(query.length > 0) {
          fetch(`${apiUrl}/api/stop/?q=${query}`)
            .then(r => r.json())
            .then(data => setSearchResults(data))
            .catch(console.error);
      }
  }, [query]);

  // 3. Pobieranie odjazdów
  useEffect(() => {
      if (!selectedStop) return;

      const fetchDepartures = async () => {
          // Budowanie filtrów
          const params = new URLSearchParams();
          params.append('stop_id', selectedStop.id.toString()); // Zakładam, że backend to obsługuje jakoś contextem, ale w specyfikacji nie podałeś jak ID przystanku przekazać do odjazdów.
          // UWAGA: Specyfikacja mówi: GET /api/stop_departures/
          // Zazwyczaj ID przystanku idzie w URL np ?stop_id=X.
          // Jeśli backend bierze to inaczej, dostosuj.
          // Przyjąłem ?stop=ID lub w ścieżce, tu używam query param `stop`.

          if(filters.lowFloor) params.append('vehicle__b_low_floor', 'true');
          if(filters.ac) params.append('vehicle__b_air_conditioning', 'true');
          if(filters.usb) params.append('vehicle__b_usb_charging', 'true');
          if(filters.ticket) params.append('vehicle__b_cash_ticket_machine', 'true'); // uproszczenie

          // HACK: Ponieważ specyfikacja nie podała jak wybrać przystanek w endpoincie odjazdów,
          // dodaję go jako param. Jeśli backend wymaga ID w URL (np /stop/ID/departures), zmień to tutaj.
          // Zakładam query param: ?stop=8
          const url = `${apiUrl}/api/stop_departures/?stop=${selectedStop.id}&${params.toString()}`;

          try {
             const res = await fetch(url);
             const data = await res.json();
             setDepartures(data);
          } catch(e) { console.error(e); }
      };
      fetchDepartures();
  }, [selectedStop, filters]);

  // 4. Obsługa Ulubionych (Toggle)
  const toggleFavorite = async (stopId: number) => {
      if (!isAuthenticated) return alert("Zaloguj się, aby dodawać do ulubionych.");
      try {
          const token = await getAccessTokenSilently();
          const favId = favorites[stopId];

          if (favId) {
              // Usuń
              await fetch(`${apiUrl}/api/favourite_stop/${favId}/`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` }});
              setFavorites(prev => { const n = {...prev}; delete n[stopId]; return n; });
          } else {
              // Dodaj
              const res = await fetch(`${apiUrl}/api/favourite_stop/`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                  body: JSON.stringify({ stop: stopId })
              });
              const data = await res.json(); // Powinien zwrócić utworzony obiekt z ID
              // Jeśli backend nie zwraca ID w response, trzeba by przeładować listę. Zakładam że zwraca.
              if(data.id) setFavorites(prev => ({...prev, [stopId]: data.id}));
              else { /* fallback refresh */ }
          }
      } catch(e) { console.error(e); }
  };

  // Komponent centrujący mapę
  const MapRecenter = ({ lat, lng }: { lat: number, lng: number }) => {
    const map = useMap();
    useEffect(() => { map.setView([lat, lng], 16); }, [lat, lng]);
    return null;
  };

  return (
    <Row className="h-100 g-0">
      {/* LEWY PANEL (Szukanie i Odjazdy) */}
      <Col md={5} className="d-flex flex-column p-3 bg-white border-end" style={{maxHeight: 'calc(100vh - 60px)', overflowY: 'auto'}}>

        {/* Wyszukiwarka */}
        <div className="mb-4">
            <h5>Wyszukaj Przystanek</h5>
            <InputGroup className="mb-2">
                <InputGroup.Text><FaSearch/></InputGroup.Text>
                <Form.Control
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    placeholder="np. Plac Grunwaldzki"
                />
            </InputGroup>

            {/* Lista podpowiedzi */}
            <ListGroup style={{maxHeight: '200px', overflowY: 'auto'}}>
                {searchResults.map(s => (
                    <ListGroup.Item key={s.id} action onClick={() => { setSelectedStop(s); setQuery(s.name); }}>
                        <div className="d-flex justify-content-between align-items-center">
                            <span>{s.name}</span>
                            <div>
                                {s.b_tram && <FaTrain className="text-danger me-2"/>}
                                {s.b_bus && <FaBus className="text-success me-2"/>}
                                <span
                                    style={{cursor: 'pointer'}}
                                    onClick={(e) => { e.stopPropagation(); toggleFavorite(s.id); }}
                                >
                                    {favorites[s.id] ? <FaHeart className="text-danger"/> : <FaRegHeart className="text-muted"/>}
                                </span>
                            </div>
                        </div>
                    </ListGroup.Item>
                ))}
            </ListGroup>
        </div>

        {selectedStop && (
            <>
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <h4 className="m-0 text-primary">{selectedStop.name}</h4>
                    <span onClick={() => toggleFavorite(selectedStop.id)} style={{cursor: 'pointer', fontSize: '1.5rem'}}>
                         {favorites[selectedStop.id] ? <FaHeart className="text-danger"/> : <FaRegHeart className="text-muted"/>}
                    </span>
                </div>

                {/* Filtry */}
                <Card className="mb-3 bg-light border-0">
                    <Card.Body className="py-2">
                        <small className="text-muted fw-bold">FILTRY POJAZDÓW:</small>
                        <div className="d-flex flex-wrap gap-3 mt-1">
                            <Form.Check type="checkbox" label={<FaWheelchair title="Niska podłoga"/>} checked={filters.lowFloor} onChange={e => setFilters({...filters, lowFloor: e.target.checked})}/>
                            <Form.Check type="checkbox" label={<FaSnowflake title="Klima"/>} checked={filters.ac} onChange={e => setFilters({...filters, ac: e.target.checked})}/>
                            <Form.Check type="checkbox" label={<FaBolt title="USB"/>} checked={filters.usb} onChange={e => setFilters({...filters, usb: e.target.checked})}/>
                            <Form.Check type="checkbox" label={<FaMoneyBillWave title="Biletomat"/>} checked={filters.ticket} onChange={e => setFilters({...filters, ticket: e.target.checked})}/>
                        </div>
                    </Card.Body>
                </Card>

                {/* Tablica odjazdów */}
                <h5 className="mb-3">Najbliższe odjazdy</h5>
                {departures.length === 0 ? <p className="text-muted">Brak odjazdów (lub błędne filtry).</p> : (
                    <ListGroup variant="flush">
                        {departures.map((d, idx) => (
                            <ListGroup.Item key={idx} className="d-flex justify-content-between align-items-center">
                                <div className="d-flex align-items-center" style={{width: '60px'}}>
                                    <h4 className="m-0 fw-bold">{d.line}</h4>
                                </div>
                                <div className="flex-grow-1 px-3">
                                    <div className="fw-bold">{d.variant.name}</div>
                                    <small className="text-muted">
                                        {d.vehicle.b_low_floor && <FaWheelchair className="me-1"/>}
                                        {d.vehicle.b_air_conditioning && <FaSnowflake className="me-1"/>}
                                    </small>
                                </div>
                                <div className="text-end">
                                    <Badge bg="primary" className="fs-6">{d.departure_time.slice(0, 5)}</Badge>
                                </div>
                            </ListGroup.Item>
                        ))}
                    </ListGroup>
                )}
            </>
        )}
      </Col>

      {/* PRAWY PANEL (Mapa) */}
      <Col md={7} className="h-100">
        <MapContainer center={[51.11, 17.03]} zoom={13} style={{ height: 'calc(100vh - 60px)', width: '100%' }}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            {selectedStop && <MapRecenter lat={selectedStop.latitude} lng={selectedStop.longitude} />}

            {allStops.map(s => (
                <Marker
                    key={s.id}
                    position={[s.latitude, s.longitude]}
                    eventHandlers={{
                        click: () => {
                            setSelectedStop(s);
                            setQuery(s.name);
                        },
                    }}
                >
                    <Popup>
                        <strong>{s.name}</strong><br/>
                        {s.b_bus && "Autobus "}{s.b_tram && "Tramwaj"}
                    </Popup>
                </Marker>
            ))}
        </MapContainer>
      </Col>
    </Row>
  );
};

export default StopSearchPage;
