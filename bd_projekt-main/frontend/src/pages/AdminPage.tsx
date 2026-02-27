import React, { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Badge, Spinner, Alert } from 'react-bootstrap';
import { useAuth0 } from '@auth0/auth0-react';
import { FaTrash, FaUserPlus, FaCheckCircle, FaTimesCircle, FaEdit } from 'react-icons/fa';
import type {AdminUser, UserRole} from '../types';

const AdminPage: React.FC = () => {
  const { getAccessTokenSilently } = useAuth0();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Stan Modala
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false); // Nowa flaga
  const [formData, setFormData] = useState({ email: '', permission: 'P' as UserRole });

  const apiUrl = import.meta.env.VITE_API_URL;

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const token = await getAccessTokenSilently();
      const res = await fetch(`${apiUrl}/api/user/admin/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Błąd pobierania listy');
      const data = await res.json();
      setUsers(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  // Obsługa otwierania modala do edycji
  const handleOpenEdit = (user: AdminUser) => {
    setFormData({ email: user.email, permission: user.permission });
    setIsEditing(true); // Blokujemy email
    setShowModal(true);
  };

  // Obsługa otwierania modala do dodawania
  const handleOpenAdd = () => {
    setFormData({ email: '', permission: 'P' });
    setIsEditing(false); // Email edytowalny
    setShowModal(true);
  };

  const handleSaveUser = async () => {
    try {
      const token = await getAccessTokenSilently();
      const res = await fetch(`${apiUrl}/api/user/admin/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (!res.ok) throw new Error('Nie udało się zapisać użytkownika');

      setShowModal(false);
      fetchUsers();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDelete = async (email: string) => {
    if (!confirm(`Czy na pewno usunąć uprawnienia dla ${email}?`)) return;
    try {
      const token = await getAccessTokenSilently();
      await fetch(`${apiUrl}/api/user/admin/`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ email, permission: 'U' })
      });
      fetchUsers();
    } catch (err) {
      alert('Błąd usuwania');
    }
  };

  return (
    <div>
      <div className="d-flex justify-content-between mb-3">
        <h3>Zarządzanie Kadrami</h3>
        <Button variant="success" onClick={handleOpenAdd}>
          <FaUserPlus className="me-2"/> Dodaj Pracownika
        </Button>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {loading ? <Spinner animation="border" /> : (
        <Table striped bordered hover responsive>
          <thead className="table-dark">
            <tr>
              <th>E-mail</th>
              <th>Rola</th>
              <th>Zarejestrowany?</th>
              <th style={{width: '200px'}}>Akcje</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.email}>
                <td>{u.email}</td>
                <td>
                  <Badge bg={u.permission === 'D' ? 'warning' : 'info'}>
                    {u.permission === 'D' ? 'Dyspozytor' : 'Planista'}
                  </Badge>
                </td>
                <td className="text-center">
                  {u.b_registered ? <FaCheckCircle className="text-success"/> : <FaTimesCircle className="text-muted"/>}
                </td>
                <td>
                  <Button variant="primary" size="sm" className="me-2" onClick={() => handleOpenEdit(u)}>
                    <FaEdit /> Edytuj
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => handleDelete(u.email)}>
                    <FaTrash /> Usuń
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <Modal show={showModal} onHide={() => setShowModal(false)}>
        <Modal.Header closeButton>
            <Modal.Title>{isEditing ? 'Edytuj Rolę' : 'Dodaj Pracownika'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Adres E-mail</Form.Label>
              <Form.Control
                type="email"
                value={formData.email}
                disabled={isEditing} // Kluczowa zmiana: nie można zmienić maila przy edycji
                onChange={e => setFormData({...formData, email: e.target.value})}
                placeholder="np. jan.kowalski@firma.com"
              />
              {isEditing && <Form.Text className="text-muted">Adresu email nie można edytować.</Form.Text>}
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Rola</Form.Label>
              <Form.Select
                value={formData.permission}
                onChange={e => setFormData({...formData, permission: e.target.value as UserRole})}
              >
                <option value="P">Planista</option>
                <option value="D">Dyspozytor</option>
              </Form.Select>
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowModal(false)}>Anuluj</Button>
          <Button variant="primary" onClick={handleSaveUser}>Zapisz zmiany</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default AdminPage;
