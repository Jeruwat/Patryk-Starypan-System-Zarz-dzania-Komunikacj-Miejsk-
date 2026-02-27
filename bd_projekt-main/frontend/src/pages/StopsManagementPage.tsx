import React, { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Badge, InputGroup } from 'react-bootstrap';
import { useAuth0 } from '@auth0/auth0-react';
import { FaTrash, FaPlus, FaMapMarkerAlt, FaSearch } from 'react-icons/fa';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import type {Stop} from '../types';

// Fix dla ikon Leaflet w Vite/React
import L from 'leaflet';
import iconMarker from 'leaflet/dist/images/marker-icon.png';
import iconRetina from 'leaflet/dist/images/marker-icon-2x.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
    iconUrl: iconMarker,
    iconRetinaUrl: iconRetina,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

// Komponent pomocniczy do klikania w mapę
const LocationPicker = ({ setPos }: { setPos: (lat: number, lng: number) => void }) => {
    useMapEvents({
        click(e) {
            setPos(e.latlng.lat, e.latlng.lng);
        },
    });
    return null;
};

const StopsManagementPage: React.FC = () => {
  const { getAccessTokenSilently } = useAuth0();
  const [stops, setStops] = useState<Stop[]>([]);
  const [search, setSearch] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [newStop, setNewStop] = useState({
      name: '', b_bus: true, b_tram: false, latitude: 51.11, longitude: 17.03
  });

  const apiUrl = import.meta.env.VITE_API_URL;

  const fetchStops = async (query = '') => {
    try {
      const token = await getAccessTokenSilently();
      const res = await fetch(`${apiUrl}/api/stop/?q=${query}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setStops(data);
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchStops(); }, []);

  const handleSave = async () => {
      try {
        const token = await getAccessTokenSilently();
        await fetch(`${apiUrl}/api/stop/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(newStop)
        });
        setShowModal(false);
        fetchStops();
      } catch(e) { alert('Błąd dodawania przystanku'); }
  };

  const handleDelete = async (id: number) => {
      if(!confirm('Usunąć przystanek?')) return;
      try {
        const token = await getAccessTokenSilently();
        await fetch(`${apiUrl}/api/stop/${id}/`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
        fetchStops();
      } catch(e) { alert('Błąd usuwania'); }
  };

  return (
    <div>
      <div className="d-flex justify-content-between mb-3">
        <h3><FaMapMarkerAlt className="me-2"/> Zarządzanie Przystankami</h3>
        <Button variant="primary" onClick={() => setShowModal(true)}><FaPlus/> Dodaj</Button>
      </div>

      <InputGroup className="mb-3">
        <InputGroup.Text><FaSearch/></InputGroup.Text>
        <Form.Control placeholder="Szukaj przystanku..." onChange={e => fetchStops(e.target.value)} />
      </InputGroup>

      <Table striped hover responsive>
        <thead className="table-dark">
            <tr><th>ID</th><th>Nazwa</th><th>Typ</th><th>Koordynaty</th><th>Akcja</th></tr>
        </thead>
        <tbody>
            {stops.map(s => (
                <tr key={s.id}>
                    <td>{s.id}</td>
                    <td>{s.name}</td>
                    <td>
                        {s.b_bus && <Badge bg="success" className="me-1">BUS</Badge>}
                        {s.b_tram && <Badge bg="danger">TRAM</Badge>}
                    </td>
                    <td>{s.latitude.toFixed(5)}, {s.longitude.toFixed(5)}</td>
                    <td><Button variant="danger" size="sm" onClick={() => handleDelete(s.id)}><FaTrash/></Button></td>
                </tr>
            ))}
        </tbody>
      </Table>

      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg">
        <Modal.Header closeButton><Modal.Title>Nowy Przystanek</Modal.Title></Modal.Header>
        <Modal.Body>
            <Form>
                <Form.Group className="mb-2"><Form.Label>Nazwa</Form.Label><Form.Control onChange={e => setNewStop({...newStop, name: e.target.value})} /></Form.Group>
                <div className="mb-3">
                    <Form.Check inline label="Autobusowy" checked={newStop.b_bus} onChange={e => setNewStop({...newStop, b_bus: e.target.checked})} />
                    <Form.Check inline label="Tramwajowy" checked={newStop.b_tram} onChange={e => setNewStop({...newStop, b_tram: e.target.checked})} />
                </div>
                <Form.Label>Lokalizacja (Kliknij na mapie)</Form.Label>
                <div style={{ height: '300px', width: '100%' }}>
                    <MapContainer center={[51.11, 17.03]} zoom={12} style={{ height: '100%', width: '100%' }}>
                        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                        <Marker position={[newStop.latitude, newStop.longitude]} />
                        <LocationPicker setPos={(lat, lng) => setNewStop({...newStop, latitude: lat, longitude: lng})} />
                    </MapContainer>
                </div>
                <div className="mt-2 text-muted small">Wybrano: {newStop.latitude.toFixed(5)}, {newStop.longitude.toFixed(5)}</div>
            </Form>
        </Modal.Body>
        <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>Anuluj</Button>
            <Button variant="success" onClick={handleSave}>Zapisz</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};
export default StopsManagementPage;
