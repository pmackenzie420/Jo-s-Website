import { useEffect, useState } from 'react';
import { fetchAdminProductOrders, updateAdminProductOrderStatus } from '../admin-api';

const STATUS = ['pending', 'contacted', 'confirmed', 'completed', 'cancelled'];
const STATUS_LABELS = {
  en: { pending: 'Pending', contacted: 'Contacted', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled' },
  fr: { pending: 'En attente', contacted: 'Contacté', confirmed: 'Confirmé', completed: 'Terminé', cancelled: 'Annulé' }
};
const STATUS_COPY = {
  en: { title: 'Product order requests', intro: 'Requests are unpaid and need manual confirmation.', empty: 'No product requests yet.', refresh: 'Refresh', loading: 'Loading requests…', error: 'Could not load requests.', status: 'Status', pickup: 'Pickup', notes: 'Notes', preference: 'Delivery preference', items: 'Items', created: 'Received' },
  fr: { title: 'Demandes de produits', intro: 'Les demandes ne sont pas payées et doivent être confirmées manuellement.', empty: 'Aucune demande pour le moment.', refresh: 'Actualiser', loading: 'Chargement des demandes…', error: 'Impossible de charger les demandes.', status: 'Statut', pickup: 'Ramassage', notes: 'Notes', preference: 'Préférence de livraison', items: 'Articles', created: 'Reçue' }
};

const formatDate = (value, lang, dateOnly = false) => {
  if (!value) return '';
  const date = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T12:00:00Z`)
    : new Date(value);
  return new Intl.DateTimeFormat(lang === 'fr' ? 'fr-CA' : 'en-CA', {
    dateStyle: 'medium', ...(dateOnly ? {} : { timeStyle: 'short' }), timeZone: 'UTC'
  }).format(date);
};

export default function AdminProductOrdersPage({ adminLanguage = 'en' }) {
  const t = STATUS_COPY[adminLanguage] || STATUS_COPY.en;
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await fetchAdminProductOrders();
      setOrders(Array.isArray(data) ? data : []);
    } catch {
      setError(t.error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const setStatus = async (id, status) => {
    try {
      await updateAdminProductOrderStatus(id, status);
      setOrders((current) => current.map((order) => order.id === id ? { ...order, status } : order));
    } catch {
      setError(t.error);
    }
  };

  return (
    <div className="admin-stack product-orders-admin">
      <section className="pickup-day">
        <div className="pickup-location-header">
          <div><h2 className="admin-page-title">{t.title}</h2><p className="admin-page-subtitle">{t.intro}</p></div>
          <button className="admin-button ghost small" type="button" onClick={load}>{t.refresh}</button>
        </div>
      </section>
      {loading && <div className="pickup-day">{t.loading}</div>}
      {error && <div className="admin-error" role="alert">{error}</div>}
      {!loading && !orders.length && <div className="pickup-day">{t.empty}</div>}
      {orders.map((order) => (
        <section className="pickup-day product-request-card" key={order.id}>
          <div className="pickup-location-header">
            <div><h3 className="pickup-location-title">{order.customer_name}</h3><small>{t.created}: {formatDate(order.created_at, adminLanguage)} · {order.id.slice(0, 8)}</small></div>
            <label className="product-request-status">{t.status}
              <select className="admin-input" value={order.status} onChange={(event) => setStatus(order.id, event.target.value)}>
                {STATUS.map((status) => <option value={status} key={status}>{STATUS_LABELS[adminLanguage]?.[status] || status}</option>)}
              </select>
            </label>
          </div>
          <div className="product-request-contact">
            <a href={`mailto:${encodeURIComponent(order.customer_email)}`}>{order.customer_email}</a>
            <a href={`tel:${encodeURIComponent(order.customer_phone)}`}>{order.customer_phone}</a>
            {order.customer_address && <span>{order.customer_address}</span>}
          </div>
          <ul className="product-request-items">{(Array.isArray(order.items) ? order.items : []).map((item, index) => <li key={`${item.sku}-${index}`}>{item.quantity} × {item.title}{item.option ? ` (${item.option})` : ''} · sample ${(Number(item.sampleUnitCents || 0) / 100).toFixed(2)} / {item.unit}</li>)}</ul>
          {order.pickup_date && <p><strong>{t.pickup}:</strong> {order.pickup_location} · {formatDate(String(order.pickup_date).slice(0, 10), adminLanguage, true)}</p>}
          {order.delivery_preference && <p><strong>{t.preference}:</strong> {order.delivery_preference}</p>}
          {order.notes && <p><strong>{t.notes}:</strong> {order.notes}</p>}
        </section>
      ))}
    </div>
  );
}
