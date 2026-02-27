import React, { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Alert, Badge, Row, Col } from 'react-bootstrap';
import { useAuth0 } from '@auth0/auth0-react';
import { FaTrash, FaPlus, FaBullhorn } from 'react-icons/fa';
import type {Announcement, RouteShort} from '../types';

const AnnouncementsPage: React.FC = () => {
  const { getAccessTokenSilently } = useAuth0();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [routes, setRoutes] = useState<RouteShort[]>([]);
  const [filterText, setFilterText] = useState('');

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [newAnn, setNewAnn] = useState({
    title: '', text: '', start_day: '', end_day: '', routes: [] as string[]
  });

  const apiUrl = import.meta.env.VITE_API_URL;

  const fetchData = async () => {
    try {
      const token = await getAccessTokenSilently();
      // Pobierz komunikaty
      const resAnn = await fetch(`${apiUrl}/api/announcement/`, { headers: { Authorization: `Bearer ${token}` } });
      const dataAnn = await resAnn.json();
      setAnnouncements(dataAnn);

      // Pobierz linie (do selecta)
      const resRoutes = await fetch(`${apiUrl}/api/route/`, { headers: { Authorization: `Bearer ${token}` } });
      const dataRoutes = await resRoutes.json();
      setRoutes(dataRoutes);
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchData(); }, []);

  const handleDelete = async (id: string) => {
    if(!confirm('Usunąć komunikat?')) return;
    try {
      const token = await getAccessTokenSilently();
      await fetch(`${apiUrl}/api/announcement/${id}/`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchData();
    } catch(err) { alert('Błąd usuwania'); }
  };

  const handleSave = async () => {
    try {
      const token = await getAccessTokenSilently();
      const res = await fetch(`${apiUrl}/api/announcement/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(newAnn)
      });
      if(!res.ok) throw new Error('Błąd zapisu');
      setShowModal(false);
      fetchData();
    } catch(e) { alert('Błąd tworzenia'); }
  };

  const handleRouteToggle = (routeId: string) => {
    setNewAnn(prev => {
        const exists = prev.routes.includes(routeId);
        if(exists) return {...prev, routes: prev.routes.filter(r => r !== routeId)};
        return {...prev, routes: [...prev.routes, routeId]};
    });
  };

  // Filtracja po stronie klienta
  const filteredAnnouncements = announcements.filter(a =>
    a.title.toLowerCase().includes(filterText.toLowerCase()) ||
    a.text.toLowerCase().includes(filterText.toLowerCase())
  );

  return (
    <div>
      <div className="d-flex justify-content-between mb-3">
        <h3><FaBullhorn className="me-2"/> Komunikaty</h3>
        <Button onClick={() => setShowModal(true)}><FaPlus/> Dodaj</Button>
      </div>

      <Form.Control
        placeholder="Filtruj po tytule lub treści..."
        className="mb-3"
        value={filterText}
        onChange={e => setFilterText(e.target.value)}
      />

      <Table striped bordered hover>
        <thead className="table-dark">
          <tr>
            <th>Tytuł</th>
            <th>Data</th>
            <th>Linie</th>
            <th>Treść</th>
            <th>Opcje</th>
          </tr>
        </thead>
        <tbody>
          {filteredAnnouncements.map(a => (
            <tr key={a.id}>
              <td className="fw-bold">{a.title}</td>
              <td>{a.start_day} <span className="text-muted">do</span> {a.end_day}</td>
              <td>
                {a.routes.length === 0 ? <Badge bg="secondary">Ogólny</Badge> :
                 a.routes.map(r => <Badge key={r} bg="info" className="me-1">{r}</Badge>)}
              </td>
              <td>{a.text}</td>
              <td>
                <Button variant="danger" size="sm" onClick={() => handleDelete(a.id)}><FaTrash/></Button>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>

      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg">
        <Modal.Header closeButton><Modal.Title>Nowy Komunikat</Modal.Title></Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
                <Form.Label>Tytuł</Form.Label>
                <Form.Control type="text" onChange={e => setNewAnn({...newAnn, title: e.target.value})} />
            </Form.Group>
            <Row>
                <Col><Form.Group className="mb-3"><Form.Label>Od</Form.Label><Form.Control type="date" onChange={e => setNewAnn({...newAnn, start_day: e.target.value})} /></Form.Group></Col>
                <Col><Form.Group className="mb-3"><Form.Label>Do</Form.Label><Form.Control type="date" onChange={e => setNewAnn({...newAnn, end_day: e.target.value})} /></Form.Group></Col>
            </Row>
            <Form.Group className="mb-3">
                <Form.Label>Treść</Form.Label>
                <Form.Control as="textarea" rows={3} onChange={e => setNewAnn({...newAnn, text: e.target.value})} />
            </Form.Group>
            <Form.Group className="mb-3">
                <Form.Label>Dotyczy linii (zostaw puste dla ogólnego)</Form.Label>
                <div className="border p-2 rounded" style={{maxHeight: '150px', overflowY: 'auto'}}>
                    {routes.map(r => (
                        <Form.Check
                            key={r.id} inline type="checkbox" label={r.id}
                            checked={newAnn.routes.includes(r.id)}
                            onChange={() => handleRouteToggle(r.id)}
                        />
                    ))}
                </div>
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>Anuluj</Button>
            <Button variant="primary" onClick={handleSave}>Publikuj</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};
export default AnnouncementsPage;
