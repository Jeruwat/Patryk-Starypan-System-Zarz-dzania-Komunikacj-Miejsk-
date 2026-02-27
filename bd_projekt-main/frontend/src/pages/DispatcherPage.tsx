import React, { useEffect, useState } from 'react';
import { Container, Row, Col, Button, Badge, Form, Table, Card, Spinner } from 'react-bootstrap';
import { useAuth0 } from '@auth0/auth0-react';
import {
    FaBus, FaTrain, FaWheelchair, FaSnowflake, FaBolt, FaFilter,
    FaUnlink, FaCheck, FaCreditCard, FaCoins
} from 'react-icons/fa';
import type {Route, RouteVariant, Trip, Vehicle} from '../types';

const DispatcherPage: React.FC = () => {
  const { getAccessTokenSilently } = useAuth0();
  const apiUrl = import.meta.env.VITE_API_URL;

  const [routes, setRoutes] = useState<Route[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);

  const [variants, setVariants] = useState<RouteVariant[]>([]);
  const [selectedVariant, setSelectedVariant] = useState<RouteVariant | null>(null);

  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);

  const [availableVehicles, setAvailableVehicles] = useState<Vehicle[]>([]);
  const [isLoadingVehicles, setIsLoadingVehicles] = useState(false);

  const [filters, setFilters] = useState({
      b_low_floor: false,
      b_air_conditioning: false,
      b_usb_charging: false,
      b_ticket_machine: false,
      min_capacity: ''
  });

  const authFetch = async (url: string, options: RequestInit = {}) => {
    const token = await getAccessTokenSilently();
    const res = await fetch(url, {
      ...options,
      headers: { ...options.headers, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
    });
    if (res.status === 409) throw new Error("Pojazd jest już zajęty lub niedostępny!");
    if (!res.ok) throw new Error(`Błąd API: ${res.statusText}`);
    return res;
  };

  useEffect(() => {
    authFetch(`${apiUrl}/api/route/`)
        .then(r => r.json())
        .then(data => {
            const sorted = data.sort((a: Route, b: Route) => {
                const numA = parseInt(a.id), numB = parseInt(b.id);
                if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
                return a.id.localeCompare(b.id);
            });
            setRoutes(sorted);
        })
        .catch(console.error);
  }, []);

  useEffect(() => {
      if(!selectedRoute) return;
      setSelectedVariant(null);
      setTrips([]);
      setSelectedTrip(null);
      authFetch(`${apiUrl}/api/route/${selectedRoute.id}/route_variant/`)
        .then(r => r.json())
        .then(setVariants)
        .catch(console.error);
  }, [selectedRoute]);

  useEffect(() => {
      if(!selectedRoute || !selectedVariant) return;
      loadTrips();
  }, [selectedVariant]);

  const loadTrips = async () => {
      if(!selectedRoute || !selectedVariant) return;
      try {
        const res = await authFetch(`${apiUrl}/api/route/${selectedRoute.id}/route_variant/${selectedVariant.id}/trip/`);
        setTrips(await res.json());
      } catch(e) { console.error(e); }
  };

  useEffect(() => {
      if(selectedTrip && !selectedTrip.vehicle) {
          fetchAvailableVehicles();
      }
  }, [selectedTrip, filters]);

  const fetchAvailableVehicles = async () => {
      if(!selectedTrip) return;
      setIsLoadingVehicles(true);

      const params = new URLSearchParams();
      const timeOnly = selectedTrip.time.length > 5 ? selectedTrip.time.slice(0, 5) : selectedTrip.time;
      params.append('time', timeOnly);

      if (selectedRoute) params.append('type', selectedRoute.type);

      if(filters.b_low_floor) params.append('b_low_floor', 'true');
      if(filters.b_air_conditioning) params.append('b_air_conditioning', 'true');
      if(filters.b_usb_charging) params.append('b_usb_charging', 'true');
      if(filters.min_capacity) params.append('passenger_capacity__gte', filters.min_capacity);

      try {
          const res = await authFetch(`${apiUrl}/api/vehicle_available/?${params.toString()}`);
          setAvailableVehicles(await res.json());
      } catch(e) { console.error(e); }
      finally { setIsLoadingVehicles(false); }
  };

  const handleAssign = async (vehicleId: string) => {
      if(!selectedRoute || !selectedVariant || !selectedTrip) return;
      try {
          const url = `${apiUrl}/api/route/${selectedRoute.id}/route_variant/${selectedVariant.id}/trip/${selectedTrip.id}/assign_vehicle/`;
          const res = await authFetch(url, {
              method: 'POST',
              body: JSON.stringify({ vehicle_id: vehicleId })
          });
          const updatedTrip = await res.json();
          // Tutaj API zazwyczaj zwraca pełny obiekt, więc jest OK
          setTrips(prev => prev.map(t => t.id === updatedTrip.id ? updatedTrip : t));
          setSelectedTrip(updatedTrip);
      } catch(e: any) { alert(e.message || "Błąd przypisywania."); }
  };

  const handleUnassign = async () => {
      if(!selectedRoute || !selectedVariant || !selectedTrip) return;
      if(!confirm("Odpiąć pojazd?")) return;
      try {
        const url = `${apiUrl}/api/route/${selectedRoute.id}/route_variant/${selectedVariant.id}/trip/${selectedTrip.id}/`;
        const res = await authFetch(url, {
            method: 'PATCH',
            body: JSON.stringify({ vehicle: null })
        });
        const updatedTrip = await res.json();
        setTrips(prev => prev.map(t => t.id === updatedTrip.id ? updatedTrip : t));
        setSelectedTrip(updatedTrip);
      } catch(e: any) { alert("Błąd odpinania."); }
  };

  // --- NOWA FUNKCJA DO OBSŁUGI KLIKNIĘCIA W KURS ---
  const handleTripClick = async (trip: Trip) => {
      // 1. Ustawiamy podstawowe dane kursu od razu (UI reaguje natychmiast)
      setSelectedTrip(trip);

      // 2. Jeśli kurs ma przypisany pojazd, pobieramy jego szczegóły
      if (trip.vehicle) {
          try {
              // Wyciągamy ID niezależnie czy vehicle to obiekt czy string/number
              const vehicleId = (typeof trip.vehicle === 'object' && trip.vehicle !== null)
                                ? trip.vehicle.id
                                : trip.vehicle;

              const res = await authFetch(`${apiUrl}/api/vehicle/?id=${vehicleId}`);
              const data = await res.json();

              // API zwraca listę, bierzemy pierwszy element
              if (Array.isArray(data) && data.length > 0) {
                  const fullVehicleData = data[0];

                  // Aktualizujemy stan selectedTrip dodając pełne dane pojazdu
                  setSelectedTrip(prev => {
                      if (prev && prev.id === trip.id) {
                          return { ...prev, vehicle: fullVehicleData };
                      }
                      return prev;
                  });
              }
          } catch (e) {
              console.error("Nie udało się pobrać szczegółów pojazdu:", e);
          }
      }
  };
  // --------------------------------------------------

  const tripsByHour: Record<number, Trip[]> = {};
  for(let i=0; i<24; i++) tripsByHour[i] = [];
  trips.forEach(t => {
      const h = parseInt(t.time.split(':')[0]);
      if(!isNaN(h)) tripsByHour[h].push(t);
  });
  for(let i=0; i<24; i++) tripsByHour[i].sort((a,b) => a.time.localeCompare(b.time));

  return (
    <Container fluid style={{ height: 'calc(100vh - 60px)', overflow: 'hidden' }} className="d-flex flex-column p-0">
      <Row className="flex-grow-1 g-0 h-100">

        <Col xs={2} md={1} className="bg-dark text-white d-flex flex-column border-end h-100" style={{ minHeight: 0 }}>
            <div className="p-2 text-center border-bottom fw-bold small flex-shrink-0">LINIE</div>
            <div className="flex-grow-1 overflow-auto custom-scroll" style={{ minHeight: 0 }}>
                {routes.map(r => (
                    <div
                        key={r.id}
                        className={`p-2 text-center border-bottom ${selectedRoute?.id === r.id ? 'bg-primary' : 'bg-transparent'}`}
                        style={{cursor: 'pointer'}}
                        onClick={() => { setSelectedRoute(r); setSelectedVariant(null); }}
                    >
                        <span className="fw-bold fs-5">{r.id}</span>
                    </div>
                ))}
            </div>
        </Col>

        <Col className="d-flex flex-column bg-light h-100 overflow-hidden" style={{ minHeight: 0 }}>

            <div className="bg-white border-bottom p-2 d-flex align-items-center gap-2 flex-wrap flex-shrink-0" style={{minHeight: '50px'}}>
                {selectedRoute ? (
                     variants.length > 0 ? variants.map(v => (
                        <Button
                            key={v.id}
                            variant={selectedVariant?.id === v.id ? "primary" : "outline-secondary"}
                            size="sm"
                            onClick={() => setSelectedVariant(v)}
                        >
                            {v.name}
                        </Button>
                    )) : <span className="text-muted small">Brak wariantów.</span>
                ) : <span className="text-muted small">Wybierz linię.</span>}
            </div>

            <Row className="flex-grow-1 g-0 overflow-hidden" style={{ minHeight: 0 }}>

                <Col md={3} className="border-end bg-white d-flex flex-column h-100 overflow-hidden">
                    <div className="p-2 bg-light border-bottom fw-bold text-center flex-shrink-0">
                        KURSY
                    </div>
                    <div className="flex-grow-1 overflow-auto p-2" style={{ minHeight: 0 }}>
                        {selectedRoute && selectedVariant ? (
                            Object.entries(tripsByHour).map(([hour, tripList]) => (
                                tripList.length > 0 && (
                                    <div key={hour} className="mb-2">
                                        <div className="text-muted small fw-bold mb-1 border-bottom">{String(hour).padStart(2, '0')}:00</div>
                                        <div className="d-flex flex-wrap gap-2">
                                            {tripList.map(t => {
                                                let variant = "secondary";
                                                if (t.vehicle) variant = "success";
                                                if (selectedTrip?.id === t.id) variant = "primary";

                                                // Logika wyświetlania ID w tooltipie
                                                const vehicleTooltip = t.vehicle
                                                    ? `Przypisany: ${(typeof t.vehicle === 'object' && t.vehicle !== null) ? t.vehicle.id : t.vehicle}`
                                                    : "Brak pojazdu";

                                                return (
                                                    <Badge
                                                        key={t.id}
                                                        bg={variant}
                                                        className="p-2 cursor-pointer user-select-none border"
                                                        style={{
                                                            cursor: 'pointer',
                                                            minWidth: '55px',
                                                            border: selectedTrip?.id === t.id ? '2px solid white' : 'none'
                                                        }}
                                                        // ZMIANA: używamy nowej funkcji zamiast setSelectedTrip
                                                        onClick={() => handleTripClick(t)}
                                                        title={vehicleTooltip}
                                                    >
                                                        {t.time.slice(0, 5)}
                                                    </Badge>
                                                )
                                            })}
                                        </div>
                                    </div>
                                )
                            ))
                        ) : <div className="text-center text-muted mt-5">Wybierz wariant</div>}
                    </div>
                </Col>

                <Col md={9} className="bg-light p-3 h-100 overflow-hidden d-flex flex-column">
                    {!selectedTrip ? (
                        <div className="h-100 d-flex align-items-center justify-content-center text-muted">
                            <h4><FaBus className="me-2"/>Wybierz kurs, aby zarządzać taborem.</h4>
                        </div>
                    ) : (
                        <Card className="h-100 shadow-sm border-0 d-flex flex-column overflow-hidden">
                            <Card.Header className="bg-white border-bottom py-3 flex-shrink-0">
                                <div className="d-flex justify-content-between align-items-center">
                                    <div>
                                        <h5 className="m-0">
                                            Kurs: <span className="text-primary fw-bold">{selectedTrip.time.slice(0,5)}</span>
                                        </h5>
                                        <small className="text-muted">
                                            Linia {selectedRoute?.id} / {selectedVariant?.name}
                                        </small>
                                    </div>
                                    {selectedTrip.vehicle ? (
                                        <Badge bg="success" className="fs-6 px-3 py-2">
                                            <FaCheck className="me-2"/> POJAZD PRZYPISANY
                                        </Badge>
                                    ) : (
                                        <Badge bg="secondary" className="fs-6 px-3 py-2">
                                            BRAK POJAZDU
                                        </Badge>
                                    )}
                                </div>
                            </Card.Header>

                            <Card.Body className="overflow-hidden p-0 d-flex flex-column h-100">
                                {/* Sprawdzamy czy mamy pełny obiekt (czy istnieje pole vehicle_model) */}
                                {selectedTrip.vehicle && (selectedTrip.vehicle as any).vehicle_model ? (
                                    <div className="p-5 text-center flex-grow-1 overflow-auto">
                                        <div className="mb-4">
                                            <span className="text-muted small text-uppercase ls-1">Numer taborowy</span>
                                            <h1 className="display-1 fw-bold text-primary m-0">
                                                {selectedTrip.vehicle.id}
                                            </h1>
                                        </div>

                                        <div className="mb-5">
                                            <h3 className="text-dark">{selectedTrip.vehicle.vehicle_model}</h3>
                                            <Badge bg="secondary" className="me-2">{selectedTrip.vehicle.type === 'B' ? 'Autobus' : 'Tramwaj'}</Badge>
                                            <Badge bg="secondary">Pojemność: {selectedTrip.vehicle.passenger_capacity}</Badge>
                                        </div>

                                        <div className="d-flex justify-content-center flex-wrap gap-3 mb-5">
                                            {selectedTrip.vehicle.b_low_floor && <div className="text-info d-flex flex-column align-items-center"><FaWheelchair size={30} /><span>Niska</span></div>}
                                            {selectedTrip.vehicle.b_air_conditioning && <div className="text-info d-flex flex-column align-items-center"><FaSnowflake size={30} /><span>Klima</span></div>}
                                            {selectedTrip.vehicle.b_usb_charging && <div className="text-warning d-flex flex-column align-items-center"><FaBolt size={30} /><span>USB</span></div>}
                                            {(selectedTrip.vehicle.b_cash_ticket_machine || selectedTrip.vehicle.b_contactless_ticket_machine) &&
                                                <div className="text-success d-flex flex-column align-items-center"><FaCreditCard size={30} /><span>Biletomat</span></div>
                                            }
                                        </div>

                                        <Button variant="outline-danger" size="lg" onClick={handleUnassign}>
                                            <FaUnlink className="me-2"/> Usuń przypisanie
                                        </Button>
                                    </div>
                                ) : (
                                    <>
                                        <div className="p-3 bg-light border-bottom flex-shrink-0">
                                            <div className="d-flex gap-3 align-items-center flex-wrap">
                                                <div className="text-muted fw-bold"><FaFilter/> Filtry:</div>
                                                <Form.Check type="checkbox" label="Niska podłoga" checked={filters.b_low_floor} onChange={e => setFilters({...filters, b_low_floor: e.target.checked})}/>
                                                <Form.Check type="checkbox" label="Klima" checked={filters.b_air_conditioning} onChange={e => setFilters({...filters, b_air_conditioning: e.target.checked})}/>
                                                <Form.Check type="checkbox" label="Biletomat (Karta)" checked={filters.b_ticket_machine} onChange={e => setFilters({...filters, b_ticket_machine: e.target.checked})}/>
                                            </div>
                                        </div>

                                        <div className="flex-grow-1 overflow-auto">
                                            {isLoadingVehicles ? (
                                                <div className="text-center p-5"><Spinner animation="border"/></div>
                                            ) : (
                                                <Table striped hover responsive className="mb-0 align-middle">
                                                    <thead className="sticky-top bg-white">
                                                        <tr>
                                                            <th>#Boczny</th>
                                                            <th>Model</th>
                                                            <th>Typ</th>
                                                            <th>Pojemność</th>
                                                            <th>Wyposażenie</th>
                                                            <th>Akcja</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {availableVehicles.map(v => (
                                                            <tr key={v.id}>
                                                                <td className="fw-bold">{v.id}</td>
                                                                <td>{v.vehicle_model}</td>
                                                                <td>{v.type === 'B' ? <FaBus/> : <FaTrain/>}</td>
                                                                <td>{v.passenger_capacity}</td>
                                                                <td>
                                                                    <div className="d-flex gap-1">
                                                                        {v.b_low_floor && <FaWheelchair title="Niska podłoga" className="text-primary"/>}
                                                                        {v.b_air_conditioning && <FaSnowflake title="Klimatyzacja" className="text-info"/>}
                                                                        {v.b_usb_charging && <FaBolt title="USB" className="text-warning"/>}
                                                                        {v.b_contactless_ticket_machine && <FaCreditCard title="Biletomat (Karta)" className="text-success"/>}
                                                                    </div>
                                                                </td>
                                                                <td>
                                                                    <Button size="sm" variant="success" onClick={() => handleAssign(v.id)}>
                                                                        Przypisz
                                                                    </Button>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                        {availableVehicles.length === 0 && (
                                                            <tr>
                                                                <td colSpan={6} className="text-center py-4 text-muted">
                                                                    Brak dostępnych pojazdów.
                                                                </td>
                                                            </tr>
                                                        )}
                                                    </tbody>
                                                </Table>
                                            )}
                                        </div>
                                    </>
                                )}
                            </Card.Body>
                        </Card>
                    )}
                </Col>
            </Row>
        </Col>
      </Row>
    </Container>
  );
};

export default DispatcherPage;
