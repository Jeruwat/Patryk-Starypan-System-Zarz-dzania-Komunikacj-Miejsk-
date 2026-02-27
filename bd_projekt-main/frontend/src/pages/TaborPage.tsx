import React, { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Badge, Row, Col, Accordion } from 'react-bootstrap';
import { useAuth0 } from '@auth0/auth0-react';
import {
    FaTrash, FaBus, FaTrain, FaPlus, FaFilter, FaSnowflake,
    FaWheelchair, FaBolt, FaMoneyBillWave, FaCreditCard, FaSearch
} from 'react-icons/fa';
import {type Vehicle, ENGINE_MAP, type VehicleType, type EngineType } from '../types';

const TaborPage: React.FC = () => {
  const { getAccessTokenSilently } = useAuth0();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);

  // -- STAN FILTRÓW --
  const initialFilters = {
    type: '',
    vehicle_model: '',
    engine_type: '',
    b_low_floor: '',
    b_air_conditioning: '',
    b_usb_charging: '',
    b_cash_ticket_machine: '',
    b_contactless_ticket_machine: ''
  };
  const [filters, setFilters] = useState(initialFilters);

  // -- STAN MODALA --
  const [showModal, setShowModal] = useState(false);
  const [newVehicle, setNewVehicle] = useState<Partial<Vehicle>>({
    type: 'B', engine_type: 'D',
    b_low_floor: true, b_air_conditioning: true,
    b_usb_charging: false, b_cash_ticket_machine: false,
    b_contactless_ticket_machine: true
  });

  const apiUrl = import.meta.env.VITE_API_URL;

  // 1. Pobieranie z pełnym filtrowaniem
  const fetchVehicles = async () => {
    try {
      const token = await getAccessTokenSilently();

      // Budowanie query stringa z niepustych filtrów
      const params = new URLSearchParams();
      params.append('ordering', 'id');

      Object.entries(filters).forEach(([key, value]) => {
        if (value !== '') {
            params.append(key, value);
        }
      });

      const res = await fetch(`${apiUrl}/api/vehicle/?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setVehicles(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { fetchVehicles(); }, []); // Pobierz przy starcie

  // Funkcja resetująca filtry
  const resetFilters = () => {
      setFilters(initialFilters);
      // fetchVehicles wywołamy ręcznie przyciskiem "Szukaj" dla optymalizacji,
      // lub dodaj filters do dependency array w useEffect jeśli wolisz auto-refresh
  };

  // 2. Usuwanie
  const handleDelete = async (id: string) => {
    if(!confirm(`Usunąć pojazd #${id}?`)) return;
    try {
      const token = await getAccessTokenSilently();
      await fetch(`${apiUrl}/api/vehicle/${id}/`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchVehicles();
    } catch(err) { alert('Błąd usuwania'); }
  };

  // 3. Dodawanie
  const handleAdd = async () => {
    try {
      const token = await getAccessTokenSilently();
      const res = await fetch(`${apiUrl}/api/vehicle/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(newVehicle)
      });
      if(!res.ok) {
          const err = await res.json();
          throw new Error(JSON.stringify(err));
      }
      setShowModal(false);
      fetchVehicles();
    } catch(err: any) { alert("Błąd: " + err.message); }
  };

  // Helper do ikonek
  const BoolIcon = ({val, icon, colorClass = "text-primary"}: {val: boolean, icon: React.ReactNode, colorClass?: string}) =>
    val ? <span className={`${colorClass} fs-5 mx-1`} title="Tak">{icon}</span> : <span className="text-muted mx-1 opacity-25" title="Nie">{icon}</span>;

  // Helper do selecta filtrującego boolean
  const BoolFilterSelect = ({label, field}: {label: string, field: keyof typeof filters}) => (
      <Form.Group as={Col} md={3} className="mb-2">
          <Form.Label className="small mb-1">{label}</Form.Label>
          <Form.Select
            size="sm"
            value={filters[field]}
            onChange={e => setFilters({...filters, [field]: e.target.value})}
          >
              <option value="">Wszystkie</option>
              <option value="true">Tak</option>
              <option value="false">Nie</option>
          </Form.Select>
      </Form.Group>
  );

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h3>Tabor</h3>
        <Button variant="primary" onClick={() => setShowModal(true)}>
            <FaPlus className="me-2"/> Dodaj Pojazd
        </Button>
      </div>

      {/* ZAAWANSOWANE FILTRY */}
      <Accordion className="mb-4 shadow-sm">
        <Accordion.Item eventKey="0">
            <Accordion.Header><FaFilter className="me-2"/> Filtrowanie Taboru</Accordion.Header>
            <Accordion.Body>
                <Form onSubmit={(e) => { e.preventDefault(); fetchVehicles(); }}>
                    <Row>
                        <Col md={3} className="mb-2">
                            <Form.Label className="small mb-1">Typ</Form.Label>
                            <Form.Select size="sm" value={filters.type} onChange={e => setFilters({...filters, type: e.target.value})}>
                                <option value="">Wszystkie</option>
                                <option value="B">Autobusy</option>
                                <option value="T">Tramwaje</option>
                            </Form.Select>
                        </Col>
                        <Col md={3} className="mb-2">
                            <Form.Label className="small mb-1">Model (zawiera)</Form.Label>
                            <Form.Control size="sm" type="text" value={filters.vehicle_model} onChange={e => setFilters({...filters, vehicle_model: e.target.value})} />
                        </Col>
                        <Col md={3} className="mb-2">
                            <Form.Label className="small mb-1">Silnik</Form.Label>
                            <Form.Select size="sm" value={filters.engine_type} onChange={e => setFilters({...filters, engine_type: e.target.value})}>
                                <option value="">Wszystkie</option>
                                {Object.entries(ENGINE_MAP).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                            </Form.Select>
                        </Col>
                    </Row>
                    <Row>
                        <BoolFilterSelect label="Niska podłoga" field="b_low_floor" />
                        <BoolFilterSelect label="Klimatyzacja" field="b_air_conditioning" />
                        <BoolFilterSelect label="Biletomat (Gotówka)" field="b_cash_ticket_machine" />
                        <BoolFilterSelect label="Biletomat (Karta)" field="b_contactless_ticket_machine" />
                    </Row>
                    <div className="d-flex justify-content-end gap-2 mt-2">
                        <Button variant="secondary" size="sm" onClick={resetFilters}>Wyczyść</Button>
                        <Button variant="primary" size="sm" type="submit"><FaSearch /> Szukaj</Button>
                    </div>
                </Form>
            </Accordion.Body>
        </Accordion.Item>
      </Accordion>

      <Table striped hover responsive className="align-middle">
        <thead className="table-dark">
            <tr>
                <th>Nr</th>
                <th>Typ</th>
                <th>Model</th>
                <th>Silnik</th>
                <th>Miejsca / Człony</th>
                <th>Udogodnienia</th>
                <th>Biletomaty</th>
                <th>Opcje</th>
            </tr>
        </thead>
        <tbody>
            {vehicles.map(v => (
                <tr key={v.id}>
                    <td className="fw-bold">#{v.id}</td>
                    <td className="text-center fs-4">
                        {v.type === 'B' ? <FaBus title="Autobus" className="text-success"/> : <FaTrain title="Tramwaj" className="text-danger"/>}
                    </td>
                    <td>{v.vehicle_model}</td>
                    <td><Badge bg="secondary">{ENGINE_MAP[v.engine_type]}</Badge></td>
                    <td>{v.passenger_capacity} os. / {v.sections_count} czł.</td>
                    <td>
                        <BoolIcon val={v.b_low_floor} icon={<FaWheelchair title="Niska podłoga"/>} />
                        <BoolIcon val={v.b_air_conditioning} icon={<FaSnowflake title="Klimatyzacja"/>} />
                        <BoolIcon val={v.b_usb_charging} icon={<FaBolt title="USB"/>} />
                    </td>
                    <td>
                         <BoolIcon val={v.b_cash_ticket_machine} icon={<FaMoneyBillWave title="Gotówka"/>} colorClass="text-success" />
                         <BoolIcon val={v.b_contactless_ticket_machine} icon={<FaCreditCard title="Karta"/>} colorClass="text-info" />
                    </td>
                    <td>
                        <Button variant="outline-danger" size="sm" onClick={() => handleDelete(v.id)}>Usuń</Button>
                    </td>
                </tr>
            ))}
        </tbody>
      </Table>

      {/* MODAL DODAWANIA */}
      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg">
        <Modal.Header closeButton><Modal.Title>Nowy Pojazd</Modal.Title></Modal.Header>
        <Modal.Body>
            <Form>
                <Row>
                    <Col md={6}>
                        <Form.Group className="mb-3">
                            <Form.Label>Numer taborowy (ID)</Form.Label>
                            <Form.Control type="text" onChange={e => setNewVehicle({...newVehicle, id: e.target.value})} />
                        </Form.Group>
                    </Col>
                    <Col md={6}>
                         <Form.Group className="mb-3">
                            <Form.Label>Model</Form.Label>
                            <Form.Control type="text" onChange={e => setNewVehicle({...newVehicle, vehicle_model: e.target.value})} />
                        </Form.Group>
                    </Col>
                </Row>
                <Row>
                    <Col md={4}>
                        <Form.Label>Typ</Form.Label>
                        <Form.Select onChange={e => setNewVehicle({...newVehicle, type: e.target.value as VehicleType})}>
                            <option value="B">Autobus</option>
                            <option value="T">Tramwaj</option>
                        </Form.Select>
                    </Col>
                    <Col md={4}>
                        <Form.Label>Silnik</Form.Label>
                        <Form.Select onChange={e => setNewVehicle({...newVehicle, engine_type: e.target.value as EngineType})}>
                            {Object.entries(ENGINE_MAP).map(([key, label]) => (
                                <option key={key} value={key}>{label}</option>
                            ))}
                        </Form.Select>
                    </Col>
                    <Col md={4}>
                        <Form.Label>Pojemność / Człony</Form.Label>
                        <div className="d-flex gap-2">
                             <Form.Control type="number" placeholder="Osoby" onChange={e => setNewVehicle({...newVehicle, passenger_capacity: +e.target.value})} />
                             <Form.Control type="number" placeholder="Człony" onChange={e => setNewVehicle({...newVehicle, sections_count: +e.target.value})} />
                        </div>
                    </Col>
                </Row>
                <hr />
                <Row>
                    <Col><Form.Check type="checkbox" label="Niska podłoga" checked={newVehicle.b_low_floor} onChange={e => setNewVehicle({...newVehicle, b_low_floor: e.target.checked})} /></Col>
                    <Col><Form.Check type="checkbox" label="Klimatyzacja" checked={newVehicle.b_air_conditioning} onChange={e => setNewVehicle({...newVehicle, b_air_conditioning: e.target.checked})} /></Col>
                    <Col><Form.Check type="checkbox" label="Ładowarki USB" checked={newVehicle.b_usb_charging} onChange={e => setNewVehicle({...newVehicle, b_usb_charging: e.target.checked})} /></Col>
                </Row>
                <Row className="mt-2">
                    <Col><Form.Check type="checkbox" label="Biletomat (Gotówka)" checked={newVehicle.b_cash_ticket_machine} onChange={e => setNewVehicle({...newVehicle, b_cash_ticket_machine: e.target.checked})} /></Col>
                    <Col><Form.Check type="checkbox" label="Biletomat (Karta)" checked={newVehicle.b_contactless_ticket_machine} onChange={e => setNewVehicle({...newVehicle, b_contactless_ticket_machine: e.target.checked})} /></Col>
                </Row>
            </Form>
        </Modal.Body>
        <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>Anuluj</Button>
            <Button variant="success" onClick={handleAdd}>Dodaj do bazy</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default TaborPage;
