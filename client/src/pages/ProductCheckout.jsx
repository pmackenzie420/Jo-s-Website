import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import PRODUCT_CATALOG from '../../../shared/products-catalog.json';
import { API_URL } from '../constants/api';
import '../styles/pages/ProductCheckout.css';

const CART_KEY = 'farm-product-cart-v1';
const TEXT = {
  en: {
    title: 'Send an order request', intro: 'We will confirm availability, final pricing, and fulfillment with you. Nothing is charged today.',
    empty: 'Your cart is empty.', back: 'Back to products', summary: 'Request summary', subtotal: 'Illustrative subtotal',
    name: 'Name', email: 'Email', phone: 'Phone', address: 'Delivery address or postal code (optional)', notes: 'Notes for the farm',
    pickupTitle: 'Fresh meat pickup', location: 'Pickup location', date: 'Pickup date', choose: 'Choose one', loading: 'Loading dates…', noDates: 'No dates currently listed',
    selectPickup: 'Choose a pickup location and date for fresh meat.', merch: 'Merch fulfillment', merchNote: 'Shipping or pickup is not set up yet. Tell us your preferred delivery option; we will confirm what is possible.',
    submit: 'Submit order request', submitting: 'Sending…', noCharge: 'This is a request only. Sample products and prices are not final; the farm will contact you before accepting or charging an order.',
    successTitle: 'Request received', success: 'Thanks! The farm has received your request and will follow up to confirm products, price, availability, and fulfillment. No payment was taken.',
    reference: 'Request reference', error: 'We could not send your request. Please try again or contact the farm directly.',
    pickupDateLoad: 'Could not load pickup dates. Please try again later.',
  },
  fr: {
    title: 'Envoyer une demande de commande', intro: 'Nous confirmerons la disponibilité, le prix final et le mode de remise. Aucun paiement n’est prélevé aujourd’hui.',
    empty: 'Votre panier est vide.', back: 'Retour aux produits', summary: 'Résumé de la demande', subtotal: 'Sous-total indicatif',
    name: 'Nom', email: 'Courriel', phone: 'Téléphone', address: 'Adresse ou code postal de livraison (facultatif)', notes: 'Notes pour la ferme',
    pickupTitle: 'Ramassage de viande fraîche', location: 'Lieu de ramassage', date: 'Date de ramassage', choose: 'Choisir', loading: 'Chargement des dates…', noDates: 'Aucune date affichée pour le moment',
    selectPickup: 'Choisissez un lieu et une date pour le ramassage de la viande.', merch: 'Remise des articles', merchNote: 'La livraison ou le ramassage des articles n’est pas encore configuré. Indiquez votre préférence; nous confirmerons les options possibles.',
    submit: 'Envoyer la demande', submitting: 'Envoi…', noCharge: 'Il s’agit uniquement d’une demande. Les produits et prix d’exemple ne sont pas définitifs; la ferme vous contactera avant d’accepter ou de facturer une commande.',
    successTitle: 'Demande reçue', success: 'Merci! La ferme a reçu votre demande et communiquera avec vous pour confirmer les produits, le prix, la disponibilité et la remise. Aucun paiement n’a été effectué.',
    reference: 'Numéro de demande', error: 'Impossible d’envoyer votre demande. Réessayez ou contactez directement la ferme.',
    pickupDateLoad: 'Impossible de charger les dates de ramassage. Réessayez plus tard.',
  }
};
const locationOptions = [
  { value: 'hemmingford', label: 'Hemmingford (Montérégie)' },
  { value: 'bristol', label: 'Bristol (Outaouais)' }
];
const formatDate = (value, lang) => {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(lang === 'fr' ? 'fr-CA' : 'en-CA', { dateStyle: 'long' }).format(date);
};
const readCart = () => {
  try { return JSON.parse(sessionStorage.getItem(CART_KEY) || '{}'); } catch { return {}; }
};

export default function ProductCheckout({ lang }) {
  const t = TEXT[lang] || TEXT.fr;
  const navigate = useNavigate();
  const [cart] = useState(readCart);
  const [form, setForm] = useState({ name: '', email: '', phone: '', address: '', notes: '', pickupLocation: '', pickupDate: '', deliveryPreference: '' });
  const [dates, setDates] = useState([]);
  const [datesLoading, setDatesLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reference, setReference] = useState('');
  const items = useMemo(() => PRODUCT_CATALOG.products
    .filter((product) => Number(cart[product.sku]?.qty) > 0)
    .map((product) => ({ ...product, qty: Number(cart[product.sku].qty), option: cart[product.sku].option || '' })), [cart]);
  const hasMeat = items.some((item) => item.category === 'meat');
  const subtotal = items.reduce((sum, item) => sum + item.sampleUnitCents * item.qty, 0);

  useEffect(() => {
    if (!hasMeat || !form.pickupLocation) { setDates([]); return; }
    let current = true;
    setDatesLoading(true);
    axios.get(`${API_URL}/pickup-dates`, { params: { location: form.pickupLocation } })
      .then(({ data }) => {
        if (current) setDates((Array.isArray(data) ? data : []).map((row) => String(row.date_value || '').slice(0, 10)).filter(Boolean));
      })
      .catch(() => { if (current) { setDates([]); setError(t.pickupDateLoad); } })
      .finally(() => { if (current) setDatesLoading(false); });
    return () => { current = false; };
  }, [form.pickupLocation, hasMeat, t.pickupDateLoad]);

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!items.length) return;
    if (hasMeat && (!form.pickupLocation || !form.pickupDate)) { setError(t.selectPickup); return; }
    setSubmitting(true);
    try {
      const { data } = await axios.post(`${API_URL}/product-orders`, {
        language: lang,
        customer: { name: form.name, email: form.email, phone: form.phone, address: form.address },
        notes: form.notes,
        pickup: hasMeat ? { location: form.pickupLocation, date: form.pickupDate } : null,
        deliveryPreference: form.deliveryPreference,
        items: items.map((item) => ({ sku: item.sku, quantity: item.qty, option: item.option }))
      });
      sessionStorage.removeItem(CART_KEY);
      setReference(data.reference || '');
    } catch (requestError) {
      setError(requestError?.response?.data?.error || t.error);
    } finally {
      setSubmitting(false);
    }
  };

  if (reference) return (
    <main className="product-checkout-page product-request-success">
      <div className="product-request-success-mark" aria-hidden="true">✓</div>
      <h1>{t.successTitle}</h1>
      <p>{t.success}</p>
      <strong>{t.reference}: {reference}</strong>
      <Link to="/products">{t.back}</Link>
    </main>
  );

  if (!items.length) return (
    <main className="product-checkout-page product-checkout-empty">
      <h1>{t.empty}</h1><Link to="/products">{t.back}</Link>
    </main>
  );

  return (
    <main className="product-checkout-page">
      <Link className="product-checkout-back" to="/products">← {t.back}</Link>
      <header className="product-checkout-header"><span className="products-eyebrow">LES FERMES SOULARD</span><h1>{t.title}</h1><p>{t.intro}</p></header>
      <div className="product-checkout-layout">
        <form className="product-request-form" onSubmit={submit}>
          <section className="product-form-section">
            <h2>{lang === 'en' ? 'Your contact details' : 'Vos coordonnées'}</h2>
            <div className="product-form-grid">
              <label>{t.name}<input required autoComplete="name" maxLength="200" value={form.name} onChange={(event) => update('name', event.target.value)} /></label>
              <label>{t.email}<input required type="email" autoComplete="email" maxLength="320" value={form.email} onChange={(event) => update('email', event.target.value)} /></label>
              <label>{t.phone}<input required type="tel" autoComplete="tel" maxLength="50" value={form.phone} onChange={(event) => update('phone', event.target.value)} /></label>
              <label>{t.address}<input autoComplete="street-address" maxLength="300" value={form.address} onChange={(event) => update('address', event.target.value)} /></label>
            </div>
          </section>
          {hasMeat && (
            <section className="product-form-section">
              <h2>{t.pickupTitle}</h2><p>{t.meat && (lang === 'en' ? 'Fresh meat is not shipped.' : 'La viande fraîche n’est pas expédiée.')}</p>
              <div className="product-form-grid">
                <label>{t.location}<select required value={form.pickupLocation} onChange={(event) => { update('pickupLocation', event.target.value); update('pickupDate', ''); }}><option value="">{t.choose}</option>{locationOptions.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</select></label>
                <label>{t.date}<select required disabled={!form.pickupLocation || datesLoading || !dates.length} value={form.pickupDate} onChange={(event) => update('pickupDate', event.target.value)}><option value="">{!form.pickupLocation ? t.choose : datesLoading ? t.loading : !dates.length ? t.noDates : t.choose}</option>{dates.map((date) => <option value={date} key={date}>{formatDate(date, lang)}</option>)}</select></label>
              </div>
            </section>
          )}
          {items.some((item) => item.category === 'merch') && (
            <section className="product-form-section"><h2>{t.merch}</h2><p>{t.merchNote}</p><label>{lang === 'en' ? 'Preferred shipping or pickup details' : 'Préférence de livraison ou de ramassage'}<input maxLength="250" value={form.deliveryPreference} onChange={(event) => update('deliveryPreference', event.target.value)} /></label></section>
          )}
          <section className="product-form-section"><label>{t.notes}<textarea rows="4" maxLength="1000" value={form.notes} onChange={(event) => update('notes', event.target.value)} /></label></section>
          <p className="product-request-nocharge">{t.noCharge}</p>
          {error && <p className="product-request-error" role="alert">{error}</p>}
          <button className="shop-checkout-button" type="submit" disabled={submitting}>{submitting ? t.submitting : t.submit}</button>
        </form>
        <aside className="product-checkout-summary"><h2>{t.summary}</h2>{items.map((item) => <div className="product-checkout-line" key={item.sku}><span>{item.qty} × {item.title[lang] || item.title.en}{item.option ? ` (${item.option})` : ''}</span><strong>${((item.sampleUnitCents * item.qty) / 100).toFixed(2)}</strong></div>)}<div className="product-checkout-total"><span>{t.subtotal}</span><strong>${(subtotal / 100).toFixed(2)}</strong></div><p>{t.noCharge}</p></aside>
      </div>
    </main>
  );
}
