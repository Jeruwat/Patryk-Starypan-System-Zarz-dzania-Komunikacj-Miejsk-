import React, { useEffect, useState } from 'react';
import { Container, Row, Col, ListGroup, Button, Form, Modal, Badge, InputGroup, Card } from 'react-bootstrap';
import { useAuth0 } from '@auth0/auth0-react';
import { FaTrash, FaPlus, FaBus, FaTrain, FaGripLines } from 'react-icons/fa';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import type { DropResult } from '@hello-pangea/dnd'; // Poprawiony import typu
import type {Route, RouteVariant, VariantStop, Trip, Stop, VariantStopPayload} from '../types';

const RoutesPage: React.FC = () => {
  const { getAccessTokenSilently } = useAuth0();
  const apiUrl = import.meta.env.VITE_API_URL;

  // --- STANY ---
  const [routes, setRoutes] = useState<Route[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);

  const [variants, setVariants] = useState<RouteVariant[]>([]);
  const [selectedVariant, setSelectedVariant] = useState<RouteVariant | null>(null);

  const [variantStops, setVariantStops] = useState<VariantStop[]>([]);
  const [allStops, setAllStops] = useState<Stop[]>([]);
  const [stopSearch, setStopSearch] = useState('');

  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTrips, setSelectedTrips] = useState<number[]>([]);

  // Modale
  const [showRouteModal, setShowRouteModal] = useState(false);
  const [newRoute, setNewRoute] = useState({ id: '', type: 'B' });
  const [showVariantModal, setShowVariantModal] = useState(false);
  const [newVariantName, setNewVariantName] = useState('');
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkData, setBulkData] = useState({ start: '06:00', end: '22:00', interval: 15 });
  const [newSingleTrip, setNewSingleTrip] = useState('12:00');

  // --- API HELPER ---
  const authFetch = async (url: string, options: RequestInit = {}) => {
    const token = await getAccessTokenSilently();
    const res = await fetch(url, {
      ...options,
      headers: { ...options.headers, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
    });
    if (!res.ok) {
        const err = await res.json();
        throw new Error(JSON.stringify(err));
    }
    return res;
  };

  // --- INIT ---
  useEffect(() => {
    const init = async () => {
        try {
            const r = await authFetch(`${apiUrl}/api/route/`);
            setRoutes(await r.json());
            const s = await fetch(`${apiUrl}/api/stop/`);
            setAllStops(await s.json());
        } catch(e) { console.error(e); }
    };
    init();
  }, []);

  // --- SORTOWANIE LINII ---
  // Logika: Liczby rosnąco, potem reszta alfabetycznie
  const sortedRoutes = [...routes].sort((a, b) => {
      const isNumA = /^\d+$/.test(a.id);
      const isNumB = /^\d+$/.test(b.id);

      if (isNumA && isNumB) return parseInt(a.id) - parseInt(b.id);
      if (isNumA) return -1; // Liczby przed literami
      if (isNumB) return 1;
      return a.id.localeCompare(b.id);
  });

  // --- LOGIKA LINII ---
  const handleAddRoute = async () => {
      try {
          await authFetch(`${apiUrl}/api/route/`, { method: 'POST', body: JSON.stringify(newRoute) });
          const r = await authFetch(`${apiUrl}/api/route/`);
          setRoutes(await r.json());
          setShowRouteModal(false);
      } catch(e: any) { alert(e.message); }
  };
  const handleDeleteRoute = async (id: string) => {
      if(!confirm('Usunąć linię? To usunie warianty!')) return;
      await authFetch(`${apiUrl}/api/route/${id}/`, { method: 'DELETE' });
      setRoutes(routes.filter(r => r.id !== id));
      if(selectedRoute?.id === id) { setSelectedRoute(null); setSelectedVariant(null); }
  };

  // --- LOGIKA WARIANTÓW ---
  useEffect(() => {
      if(!selectedRoute) return;
      authFetch(`${apiUrl}/api/route/${selectedRoute.id}/route_variant/`)
        .then(r => r.json())
        .then(setVariants)
        .catch(console.error);
  }, [selectedRoute]);

  const handleAddVariant = async () => {
      if(!selectedRoute) return;
      try {
          await authFetch(`${apiUrl}/api/route/${selectedRoute.id}/route_variant/`, {
              method: 'POST', body: JSON.stringify({ name: newVariantName, route: selectedRoute.id })
          });
          const r = await authFetch(`${apiUrl}/api/route/${selectedRoute.id}/route_variant/`);
          setVariants(await r.json());
          setShowVariantModal(false);
      } catch(e: any) { alert(e.message); }
  };
  const handleDeleteVariant = async (vid: string) => {
      if(!confirm('Usunąć wariant?')) return;
      await authFetch(`${apiUrl}/api/route/${selectedRoute!.id}/route_variant/${vid}/`, { method: 'DELETE' });
      setVariants(variants.filter(v => v.id !== vid));
      if(selectedVariant?.id === vid) setSelectedVariant(null);
  };

  // --- LOGIKA PRZYSTANKÓW I KURSÓW ---
  useEffect(() => {
      if(!selectedRoute || !selectedVariant) return;
      refreshStopsAndTrips();
  }, [selectedVariant]);

  const refreshStopsAndTrips = async () => {
      if(!selectedRoute || !selectedVariant) return;
      const resStops = await authFetch(`${apiUrl}/api/route/${selectedRoute.id}/route_variant/${selectedVariant.id}/stop/`);
      setVariantStops(await resStops.json());
      const resTrips = await authFetch(`${apiUrl}/api/route/${selectedRoute.id}/route_variant/${selectedVariant.id}/trip/`);
      setTrips(await resTrips.json());
      setSelectedTrips([]);
  };

  const saveStopsOrder = async (newStops: VariantStop[]) => {
      const payload: VariantStopPayload[] = newStops.map(s => ({
          stop_id: s.stop.id,
          time_from_start: s.time_from_start
      }));
      try {
          await authFetch(`${apiUrl}/api/route/${selectedRoute!.id}/route_variant/${selectedVariant!.id}/stop/`, {
              method: 'POST', body: JSON.stringify(payload)
          });
      } catch(e) { console.error(e); alert("Błąd zapisu kolejności!"); }
  };

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const items = Array.from(variantStops);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);
    if(items.length > 0) items[0].time_from_start = 0;
    setVariantStops(items);
    saveStopsOrder(items);
  };

  const handleAddStop = (stop: Stop) => {
      const newStop: VariantStop = { stop: stop, time_from_start: 0 };
      const newOrder = [...variantStops, newStop];
      if(newOrder.length === 1) newOrder[0].time_from_start = 0;
      setVariantStops(newOrder);
      saveStopsOrder(newOrder);
      setStopSearch('');
  };

  const handleRemoveStop = (idx: number) => {
      const newOrder = [...variantStops];
      newOrder.splice(idx, 1);
      if(newOrder.length > 0) newOrder[0].time_from_start = 0;
      setVariantStops(newOrder);
      saveStopsOrder(newOrder);
  };

  const handleTimeChange = (idx: number, newVal: string) => {
      const val = parseInt(newVal) || 0;
      const newOrder = [...variantStops];
      newOrder[idx].time_from_start = val;
      if(idx === 0) newOrder[0].time_from_start = 0;
      setVariantStops(newOrder);
  };

  // --- LOGIKA KURSÓW ---
  const handleAddTrip = async () => {
      try {
          await authFetch(`${apiUrl}/api/route/${selectedRoute!.id}/route_variant/${selectedVariant!.id}/trip/`, {
              method: 'POST', body: JSON.stringify({ time: newSingleTrip })
          });
          refreshStopsAndTrips();
      } catch(e: any) { alert(e.message); }
  };

  const handleBulkAdd = async () => {
      try {
          await authFetch(`${apiUrl}/api/route/${selectedRoute!.id}/route_variant/${selectedVariant!.id}/trip_bulk/`, {
              method: 'POST', body: JSON.stringify(bulkData)
          });
          setShowBulkModal(false);
          refreshStopsAndTrips();
      } catch(e: any) { alert(e.message); }
  };

  const handleDeleteSelectedTrips = async () => {
      if(!confirm(`Usunąć ${selectedTrips.length} kursów?`)) return;
      try {
          await Promise.all(selectedTrips.map(id =>
               authFetch(`${apiUrl}/api/route/${selectedRoute!.id}/route_variant/${selectedVariant!.id}/trip/${id}/`, { method: 'DELETE' })
          ));
          refreshStopsAndTrips();
      } catch(e) { alert("Błąd usuwania"); }
  };

  const tripsByHour: Record<number, Trip[]> = {};
  for(let i=0; i<24; i++) tripsByHour[i] = [];
  trips.forEach(t => {
      const h = parseInt(t.time.split(':')[0]);
      if(!isNaN(h)) tripsByHour[h].push(t);
  });
  for(let i=0; i<24; i++) tripsByHour[i].sort((a,b) => a.time.localeCompare(b.time));

  return (
    // FIX #6: calc(100vh - 60px) zapewnia, że body się nie scrolluje (o ile navbar ma ~60px)
    <Container fluid style={{ height: 'calc(100vh - 60px)' }} className="d-flex flex-column p-0">
      <Row className="flex-grow-1 g-0 h-100">

        {/* LEWY PASEK: LINIE */}
        <Col xs={2} md={1} className="bg-dark text-white d-flex flex-column border-end" style={{maxHeight: '100%'}}>
            <div className="p-2 text-center border-bottom fw-bold small flex-shrink-0">LINIE</div>

            {/* FIX #1: Lista scrollowalna */}
            <div className="flex-grow-1 overflow-auto">
                {sortedRoutes.map(r => ( // FIX #5: Używamy posortowanej listy
                    <div
                        key={r.id}
                        className={`p-2 text-center border-bottom position-relative ${selectedRoute?.id === r.id ? 'bg-primary' : 'bg-transparent'}`}
                        style={{cursor: 'pointer', height: '50px'}}
                        onClick={() => { setSelectedRoute(r); setSelectedVariant(null); }}
                    >
                        <span className="fw-bold fs-5">{r.id}</span>
                        {selectedRoute?.id === r.id && (
                            <FaTrash
                                className="position-absolute top-0 end-0 m-1 text-danger small"
                                style={{fontSize: '0.7rem'}}
                                onClick={(e) => { e.stopPropagation(); handleDeleteRoute(r.id); }}
                            />
                        )}
                    </div>
                ))}
            </div>

            {/* Przycisk dodawania zawsze widoczny na dole */}
            <div className="p-2 text-center border-top flex-shrink-0">
                <Button variant="success" className="rounded-circle" onClick={() => setShowRouteModal(true)} title="Dodaj linię">
                    <FaPlus />
                </Button>
            </div>
        </Col>

        {/* GŁÓWNA CZĘŚĆ */}
        <Col className="d-flex flex-column bg-light h-100 overflow-hidden">

            {/* GÓRNY PASEK: WARIANTY */}
            {selectedRoute ? (
                // FIX #2: flex-wrap + brak sztywnego height
                <div className="bg-white border-bottom p-2 d-flex align-items-center gap-2 flex-wrap flex-shrink-0">
                    <span className="text-muted small fw-bold me-2">WARIANTY:</span>
                    {variants.map(v => (
                        <Button
                            key={v.id}
                            variant={selectedVariant?.id === v.id ? "primary" : "outline-secondary"}
                            size="sm"
                            onClick={() => setSelectedVariant(v)}
                            className="d-flex align-items-center"
                        >
                            {v.name}
                            {selectedVariant?.id === v.id && (
                                <span className="ms-2 text-light" onClick={(e) => { e.stopPropagation(); handleDeleteVariant(v.id); }}>
                                    &times;
                                </span>
                            )}
                        </Button>
                    ))}
                    <Button variant="outline-success" size="sm" onClick={() => setShowVariantModal(true)}>
                        <FaPlus />
                    </Button>
                </div>
            ) : <div className="p-3 text-muted">Wybierz linię z paska po lewej.</div>}

            {/* CONTENT WŁAŚCIWY */}
            {selectedRoute && selectedVariant && (
                <Row className="flex-grow-1 g-0 overflow-hidden">

                    {/* KOLUMNA 1: TRASA */}
                    <Col md={4} className="border-end d-flex flex-column h-100 bg-white">
                        <div className="p-2 bg-light border-bottom fw-bold text-center flex-shrink-0">
                            TRASA
                        </div>

                        <div className="flex-grow-1 overflow-auto p-2">
                            <DragDropContext onDragEnd={onDragEnd}>
                                <Droppable droppableId="stops-list">
                                    {(provided) => (
                                        <div {...provided.droppableProps} ref={provided.innerRef}>
                                            {variantStops.map((item, index) => (
                                                <Draggable key={`${item.stop.id}_${index}`} draggableId={`${item.stop.id}_${index}`} index={index}>
                                                    {(provided) => (
                                                        <Card
                                                            ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps}
                                                            className="mb-2 shadow-sm"
                                                        >
                                                            <Card.Body className="p-2 d-flex align-items-center">
                                                                <FaGripLines className="text-muted me-2" />
                                                                <div className="flex-grow-1 lh-1">
                                                                    <div className="fw-bold">{item.stop.name}</div>
                                                                    <small className="text-muted">
                                                                        {item.stop.b_tram && <FaTrain className="me-1"/>}
                                                                        {item.stop.b_bus && <FaBus />}
                                                                    </small>
                                                                </div>
                                                                <div className="d-flex align-items-center">
                                                                    <Form.Control
                                                                        type="number" size="sm"
                                                                        value={item.time_from_start}
                                                                        disabled={index === 0}
                                                                        className="me-2 text-center"
                                                                        style={{width: '60px'}}
                                                                        onChange={(e) => handleTimeChange(index, e.target.value)}
                                                                        onBlur={() => saveStopsOrder(variantStops)}
                                                                    />
                                                                    <span className="small text-muted me-2">min</span>
                                                                    <Button variant="link" className="text-danger p-0" onClick={() => handleRemoveStop(index)}>
                                                                        &times;
                                                                    </Button>
                                                                </div>
                                                            </Card.Body>
                                                        </Card>
                                                    )}
                                                </Draggable>
                                            ))}
                                            {provided.placeholder}
                                        </div>
                                    )}
                                </Droppable>
                            </DragDropContext>
                        </div>

                        {/* DODAWANIE PRZYSTANKU (Footer kolumny) */}
                        <div className="p-2 border-top bg-light flex-shrink-0 position-relative">
                             <InputGroup size="sm">
                                <Form.Control
                                    placeholder="Wpisz nazwę przystanku..."
                                    value={stopSearch}
                                    onChange={e => setStopSearch(e.target.value)}
                                />
                             </InputGroup>
                             {/* FIX #3: Dropup (bottom: 100%) */}
                             {stopSearch.length > 1 && (
                                 <ListGroup className="mt-1 shadow position-absolute" style={{bottom: '100%', left: '10px', right: '10px', maxHeight: '300px', overflowY: 'auto', zIndex: 1000, marginBottom: '5px'}}>
                                     {allStops
                                        .filter(s => s.name.toLowerCase().includes(stopSearch.toLowerCase()))
                                        .slice(0, 5)
                                        .map(s => (
                                            <ListGroup.Item key={s.id} action onClick={() => handleAddStop(s)}>
                                                {s.name} <small>({s.id})</small>
                                            </ListGroup.Item>
                                        ))
                                     }
                                 </ListGroup>
                             )}
                        </div>
                    </Col>

                    {/* KOLUMNA 2: KURSY */}
                    <Col md={8} className="d-flex flex-column h-100 bg-light">
                         <div className="p-2 bg-white border-bottom d-flex justify-content-between align-items-center flex-shrink-0">
                            <span className="fw-bold">ROZKŁAD JAZDY</span>
                            <span className="small text-muted">Zaznaczono: {selectedTrips.length}</span>
                         </div>

                         {/* LISTA KURSÓW */}
                         <div className="flex-grow-1 overflow-auto p-3">
                             {Object.entries(tripsByHour).map(([hour, tripList]) => (
                                 <Row key={hour} className="mb-2 border-bottom pb-1 align-items-center">
                                     <Col xs={1} className="text-end fw-bold text-muted border-end pe-3">
                                         {String(hour).padStart(2, '0')}
                                     </Col>
                                     <Col className="d-flex flex-wrap gap-2">
                                         {tripList.length === 0 ? <small className="text-muted opacity-50">-</small> :
                                            tripList.map(t => {
                                                const isSel = selectedTrips.includes(t.id);
                                                return (
                                                    <Badge
                                                        key={t.id}
                                                        bg={isSel ? "danger" : "primary"}
                                                        className="p-2 cursor-pointer user-select-none"
                                                        style={{cursor: 'pointer', minWidth: '50px'}}
                                                        onClick={() => setSelectedTrips(prev =>
                                                            isSel ? prev.filter(id => id !== t.id) : [...prev, t.id]
                                                        )}
                                                    >
                                                        {t.time.slice(3, 5)}
                                                    </Badge>
                                                )
                                            })
                                         }
                                     </Col>
                                 </Row>
                             ))}
                         </div>

                         {/* FIX #4: FOOTER Z AKCJAMI (Bulk/Delete/Add) */}
                         <div className="p-2 bg-white border-top d-flex justify-content-between align-items-center flex-shrink-0">

                             {/* LEWA: Bulk & Delete */}
                             <div className="d-flex gap-2">
                                <Button size="sm" variant="outline-danger" disabled={selectedTrips.length === 0} onClick={handleDeleteSelectedTrips}>
                                    Usuń wybrane
                                </Button>
                                <Button size="sm" variant="outline-primary" onClick={() => setShowBulkModal(true)}>
                                    Generuj (Bulk)
                                </Button>
                             </div>

                             {/* PRAWA: Pojedynczy kurs */}
                             <div className="d-flex align-items-center gap-2">
                                 <span className="small d-none d-md-inline">Dodaj kurs:</span>
                                 <Form.Control
                                    type="time" size="sm" style={{width: '100px'}}
                                    value={newSingleTrip} onChange={e => setNewSingleTrip(e.target.value)}
                                 />
                                 <Button size="sm" variant="success" onClick={handleAddTrip}><FaPlus/></Button>
                             </div>
                         </div>
                    </Col>
                </Row>
            )}
        </Col>

        {/* --- MODALE --- */}
        <Modal show={showRouteModal} onHide={() => setShowRouteModal(false)} size="sm">
            <Modal.Header closeButton><Modal.Title>Nowa Linia</Modal.Title></Modal.Header>
            <Modal.Body>
                <Form.Group className="mb-2">
                    <Form.Label>Numer/Symbol</Form.Label>
                    <Form.Control maxLength={16} value={newRoute.id} onChange={e => setNewRoute({...newRoute, id: e.target.value})} />
                </Form.Group>
                <Form.Select value={newRoute.type} onChange={e => setNewRoute({...newRoute, type: e.target.value as any})}>
                    <option value="B">Autobus</option>
                    <option value="T">Tramwaj</option>
                </Form.Select>
            </Modal.Body>
            <Modal.Footer><Button onClick={handleAddRoute}>Dodaj</Button></Modal.Footer>
        </Modal>

        <Modal show={showVariantModal} onHide={() => setShowVariantModal(false)}>
            <Modal.Header closeButton><Modal.Title>Nowy Wariant Trasy</Modal.Title></Modal.Header>
            <Modal.Body>
                <Form.Label>Nazwa (np. KRZYKI - OSOBOWICE)</Form.Label>
                <Form.Control value={newVariantName} onChange={e => setNewVariantName(e.target.value)} />
            </Modal.Body>
            <Modal.Footer><Button onClick={handleAddVariant}>Utwórz</Button></Modal.Footer>
        </Modal>

        <Modal show={showBulkModal} onHide={() => setShowBulkModal(false)}>
            <Modal.Header closeButton><Modal.Title>Generuj Kursy</Modal.Title></Modal.Header>
            <Modal.Body>
                <Row>
                    <Col><Form.Label>Start</Form.Label><Form.Control type="time" value={bulkData.start} onChange={e => setBulkData({...bulkData, start: e.target.value})}/></Col>
                    <Col><Form.Label>Koniec</Form.Label><Form.Control type="time" value={bulkData.end} onChange={e => setBulkData({...bulkData, end: e.target.value})}/></Col>
                </Row>
                <Form.Group className="mt-3">
                    <Form.Label>Interwał (minuty)</Form.Label>
                    <Form.Control type="number" value={bulkData.interval} onChange={e => setBulkData({...bulkData, interval: +e.target.value})}/>
                </Form.Group>
            </Modal.Body>
            <Modal.Footer><Button onClick={handleBulkAdd}>Generuj</Button></Modal.Footer>
        </Modal>
      </Row>
    </Container>
  );
};

export default RoutesPage;
