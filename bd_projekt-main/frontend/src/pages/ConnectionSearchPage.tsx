import React, { useEffect, useState } from 'react';
import { Container, Row, Col, Form, Button, ListGroup, Card, Badge, Alert, Spinner } from 'react-bootstrap';
import { useAuth0 } from '@auth0/auth0-react';
import {
    FaSearch, FaStar, FaTrash, FaExchangeAlt, FaArrowRight,
    FaBus, FaTrain, FaWheelchair, FaSnowflake, FaClock
} from 'react-icons/fa';
import type { Stop, FavouriteConnection, ConnectionResult } from '../types';

const ConnectionSearchPage: React.FC = () => {
    const { getAccessTokenSilently, isAuthenticated } = useAuth0();
    const apiUrl = import.meta.env.VITE_API_URL;

    // --- STANY DANYCH ---
    const [allStops, setAllStops] = useState<Stop[]>([]);
    const [favorites, setFavorites] = useState<FavouriteConnection[]>([]);
    const [results, setResults] = useState<ConnectionResult[]>([]);

    // --- STANY FORMULARZA ---
    const [startQuery, setStartQuery] = useState('');
    const [endQuery, setEndQuery] = useState('');
    const [selectedStart, setSelectedStart] = useState<Stop | null>(null);
    const [selectedEnd, setSelectedEnd] = useState<Stop | null>(null);

    // Filtry
    const [filterBus, setFilterBus] = useState(true);
    const [filterTram, setFilterTram] = useState(true);
    const [filterLowFloor, setFilterLowFloor] = useState(false);
    const [filterAC, setFilterAC] = useState(false);

    // --- UI ---
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Pobranie przystanków i ulubionych na starcie
    useEffect(() => {
        const fetchData = async () => {
            try {
                const token = await getAccessTokenSilently();

                // 1. Przystanki
                const stopsRes = await fetch(`${apiUrl}/api/stop/`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (stopsRes.ok) setAllStops(await stopsRes.json());

                // 2. Ulubione połączenia
                fetchFavorites(token);

            } catch (err) {
                console.error("Błąd inicjalizacji:", err);
            }
        };
        if (isAuthenticated) fetchData();
    }, [isAuthenticated, getAccessTokenSilently]);

    const fetchFavorites = async (token: string) => {
        const res = await fetch(`${apiUrl}/api/favourite_connection/`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) setFavorites(await res.json());
    };

    // --- OBSŁUGA ULUBIONYCH ---
    const handleAddFavorite = async () => {
        if (!selectedStart || !selectedEnd) return;
        try {
            const token = await getAccessTokenSilently();
            const res = await fetch(`${apiUrl}/api/favourite_connection/`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    start_stop: selectedStart.id,
                    end_stop: selectedEnd.id
                })
            });
            if (res.ok) fetchFavorites(token);
        } catch (e) {
            console.error(e);
        }
    };

    const handleDeleteFavorite = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation(); // Żeby nie klikało w element listy
        try {
            const token = await getAccessTokenSilently();
            await fetch(`${apiUrl}/api/favourite_connection/${id}/`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` }
            });
            fetchFavorites(token);
        } catch (e) { console.error(e); }
    };

    const handleSelectFavorite = (fav: FavouriteConnection) => {
        const start = allStops.find(s => s.id === fav.start_stop);
        const end = allStops.find(s => s.id === fav.end_stop);

        if (start) {
            setSelectedStart(start);
            setStartQuery(start.name);
        }
        if (end) {
            setSelectedEnd(end);
            setEndQuery(end.name);
        }
    };

    // --- WYSZUKIWANIE POŁĄCZEŃ ---
    const handleSearch = async () => {
        if (!selectedStart || !selectedEnd) {
            setError("Wybierz przystanek początkowy i końcowy.");
            return;
        }
        setLoading(true);
        setError(null);
        setResults([]);

        try {
            const token = await getAccessTokenSilently();

            // Budowanie URL z parametrami
            const params = new URLSearchParams();
            params.append('start_stop', selectedStart.id.toString());
            params.append('end_stop', selectedEnd.id.toString());
            if (filterBus) params.append('vehicle_type', 'B');
            if (filterTram) params.append('vehicle_type', 'T');

            const res = await fetch(`${apiUrl}/api/connection/?${params.toString()}`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (res.ok) {
                let data: ConnectionResult[] = await res.json();

                // Filtrowanie client-side po cechach pojazdu (bo backend filtruje tylko typ)
                // Jeśli zaznaczono 'Niska podłoga', każdy sub_trip musi mieć low_floor=true
                if (filterLowFloor) {
                    data = data.filter(conn => conn.sub_trips.every(st => st.vehicle.b_low_floor));
                }
                if (filterAC) {
                    data = data.filter(conn => conn.sub_trips.every(st => st.vehicle.b_air_conditioning));
                }

                // Sortowanie i odfiltrowanie przeszłych (opcjonalne, backend zwraca posortowane, ale sprawdźmy czas)
                const now = new Date();
                data = data.filter(conn => new Date(conn.start_time) > now);

                setResults(data);
                if (data.length === 0) setError("Brak połączeń spełniających kryteria.");
            } else {
                setError("Błąd pobierania połączeń.");
            }
        } catch (err) {
            setError("Wystąpił błąd sieciowy.");
        } finally {
            setLoading(false);
        }
    };

    // Pomocnik do wyświetlania nazw przystanków w ulubionych
    const getStopName = (id: number) => allStops.find(s => s.id === id)?.name || `ID: ${id}`;

    // Pomocnik do czasu
    const formatTime = (isoString: string) => {
        const date = new Date(isoString);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const getMinutesToLeave = (isoString: string) => {
        const diff = (new Date(isoString).getTime() - new Date().getTime()) / 60000;
        const mins = Math.floor(diff);
        return mins <= 0 ? "< 1 min" : `${mins} min`;
    };

    // Pomocniczy komponent do Autocomplete (żeby nie powielać kodu)
    const renderStopInput = (
        label: string,
        query: string,
        setQuery: (v: string) => void,
        selected: Stop | null,
        setSelected: (s: Stop | null) => void
    ) => (
        <Form.Group className="mb-3 position-relative">
            <Form.Label>{label}</Form.Label>
            <Form.Control
                type="text"
                placeholder="Wpisz nazwę przystanku..."
                value={query}
                onChange={e => {
                    setQuery(e.target.value);
                    if (selected && e.target.value !== selected.name) setSelected(null);
                }}
                isValid={!!selected}
            />
            {query.length > 1 && !selected && (
                <ListGroup className="position-absolute w-100 shadow" style={{ zIndex: 1000, maxHeight: '200px', overflowY: 'auto' }}>
                    {allStops
                        .filter(s => s.name.toLowerCase().includes(query.toLowerCase()))
                        .slice(0, 5)
                        .map(s => (
                            <ListGroup.Item action key={s.id} onClick={() => {
                                setSelected(s);
                                setQuery(s.name);
                            }}>
                                {s.name} <small className="text-muted">({s.b_tram ? 'T' : ''}{s.b_bus ? 'B' : ''})</small>
                            </ListGroup.Item>
                        ))}
                </ListGroup>
            )}
        </Form.Group>
    );

    return (
        <Container className="py-4">
            <Row>
                {/* LEWA KOLUMNA: Wyszukiwanie */}
                <Col md={4}>
                    <Card className="mb-4 shadow-sm">
                        <Card.Header className="bg-primary text-white">Wyszukaj połączenie</Card.Header>
                        <Card.Body>
                            {renderStopInput("Początek", startQuery, setStartQuery, selectedStart, setSelectedStart)}
                            {renderStopInput("Koniec", endQuery, setEndQuery, selectedEnd, setSelectedEnd)}

                            <div className="d-grid gap-2 mb-3">
                                <Button variant="success" size="lg" onClick={handleSearch} disabled={loading}>
                                    {loading ? <Spinner animation="border" size="sm" /> : <><FaSearch /> Szukaj</>}
                                </Button>
                                <Button variant="outline-warning" onClick={handleAddFavorite} disabled={!selectedStart || !selectedEnd}>
                                    <FaStar /> Zapisz do ulubionych
                                </Button>
                            </div>
                        </Card.Body>
                    </Card>

                    {/* FILTRY */}
                    <Card className="mb-4 shadow-sm">
                        <Card.Header>Filtrowanie</Card.Header>
                        <Card.Body>
                            <strong>Typ pojazdu:</strong>
                            <div className="mb-2">
                                <Form.Check inline label="Autobus" checked={filterBus} onChange={e => setFilterBus(e.target.checked)} />
                                <Form.Check inline label="Tramwaj" checked={filterTram} onChange={e => setFilterTram(e.target.checked)} />
                            </div>
                            <hr />
                            <strong>Wyposażenie:</strong>
                            <div>
                                <Form.Check inline label="Niska podłoga" checked={filterLowFloor} onChange={e => setFilterLowFloor(e.target.checked)} />
                                <Form.Check inline label="Klimatyzacja" checked={filterAC} onChange={e => setFilterAC(e.target.checked)} />
                            </div>
                        </Card.Body>
                    </Card>

                    {/* ULUBIONE */}
                    <h5 className="mb-3 text-muted">Ulubione Trasy</h5>
                    <ListGroup variant="flush" className="shadow-sm bg-white rounded">
                        {favorites.length === 0 && <div className="p-3 text-muted text-center">Brak zapisanych tras</div>}
                        {favorites.map(fav => (
                            <ListGroup.Item key={fav.id} action onClick={() => handleSelectFavorite(fav)} className="d-flex justify-content-between align-items-center">
                                <div>
                                    <span className="fw-bold">{getStopName(fav.start_stop)}</span>
                                    <FaArrowRight className="mx-2 text-muted" size={12} />
                                    <span className="fw-bold">{getStopName(fav.end_stop)}</span>
                                </div>
                                <Button variant="link" className="text-danger p-0" onClick={(e) => handleDeleteFavorite(fav.id, e)}>
                                    <FaTrash />
                                </Button>
                            </ListGroup.Item>
                        ))}
                    </ListGroup>
                </Col>

                {/* PRAWA KOLUMNA: Wyniki */}
                <Col md={8}>
                    <h4 className="mb-3">Dostępne połączenia</h4>
                    {error && <Alert variant="danger">{error}</Alert>}

                    {results.length === 0 && !loading && !error && (
                        <div className="text-center text-muted mt-5">
                            <FaSearch size={48} className="mb-3 opacity-25" />
                            <p>Wprowadź przystanki i kliknij Szukaj</p>
                        </div>
                    )}

                    <ListGroup>
                        {results.map((conn, idx) => (
                            <ListGroup.Item key={idx} className="mb-3 shadow-sm border rounded">
                                <Row className="align-items-center">
                                    {/* Czas i Status */}
                                    <Col md={3} className="text-center border-end">
                                        <h3 className="mb-0 text-primary">{formatTime(conn.start_time)}</h3>
                                        <small className="text-muted">Dojazd: {formatTime(conn.end_time)}</small>
                                        <div className="mt-2">
                                            <Badge bg="success" className="px-3 py-2 fs-6">
                                                Za {getMinutesToLeave(conn.start_time)}
                                            </Badge>
                                        </div>
                                    </Col>

                                    {/* Szczegóły trasy */}
                                    <Col md={9}>
                                        <div className="d-flex align-items-center flex-wrap">
                                            {conn.sub_trips.map((trip, tripIdx) => (
                                                <React.Fragment key={tripIdx}>
                                                    {/* Przesiadka? */}
                                                    {tripIdx > 0 && (
                                                        <div className="mx-3 text-center text-muted" style={{minWidth: '60px'}}>
                                                            <FaExchangeAlt />
                                                            <div style={{fontSize: '0.7rem'}}>Przesiadka</div>
                                                            <div style={{fontSize: '0.7rem'}}>{getStopName(trip.start_stop)}</div>
                                                        </div>
                                                    )}

                                                    {/* Kafel przejazdu */}
                                                    <div className="d-flex align-items-center bg-light p-2 rounded border">
                                                        <Badge bg={trip.vehicle.type === 'T' ? 'info' : 'warning'} className="me-2 fs-5">
                                                            {trip.vehicle.type === 'T' ? <FaTrain /> : <FaBus />} {trip.line_name}
                                                        </Badge>
                                                        <div>
                                                            <div className="fw-bold">{getStopName(trip.end_stop)}</div>
                                                            <small className="text-muted d-flex gap-2">
                                                                {trip.vehicle.b_low_floor && <span title="Niska podłoga"><FaWheelchair/></span>}
                                                                {trip.vehicle.b_air_conditioning && <span title="Klimatyzacja"><FaSnowflake/></span>}
                                                            </small>
                                                        </div>
                                                    </div>
                                                </React.Fragment>
                                            ))}
                                        </div>
                                        <div className="mt-2 text-muted small text-end">
                                            Całkowity czas: {Math.round((new Date(conn.end_time).getTime() - new Date(conn.start_time).getTime()) / 60000)} min
                                        </div>
                                    </Col>
                                </Row>
                            </ListGroup.Item>
                        ))}
                    </ListGroup>
                </Col>
            </Row>
        </Container>
    );
};

export default ConnectionSearchPage;
