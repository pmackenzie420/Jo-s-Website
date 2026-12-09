import { Link, useLocation } from 'react-router-dom';
import ShopQuantity from './ShopQuantity';
import { cartItems, formatPrice } from '../utils/productCart';
import '../styles/components/ProductCart.css';

export default function ProductCartDrawer({ drawer, cart, count, quantity, lang }) {
  const fr = lang === 'fr';
  const location = useLocation();
  const items = cartItems(cart, lang);
  const total = items.reduce((sum, item) => sum + item.qty * item.sampleUnitCents, 0);
  const close = () => drawer.current.close();
  return <dialog ref={drawer} className="shop-drawer" id="product-cart" aria-labelledby="cart-title"
    onClick={e => { if (e.target === e.currentTarget && e.clientX < e.currentTarget.getBoundingClientRect().left) close(); }}>
    <div className="shop-drawer-layout">
      <header><h2 id="cart-title">{fr ? 'Panier de produits' : 'Product cart'} <small>({count})</small></h2>
        <button autoFocus type="button" onClick={close} aria-label={fr ? 'Fermer le panier' : 'Close cart'}>×</button>
      </header>
      {items.length ? <>
        <ul>{items.map(item => {
          const name = [item.title[lang], item.option].filter(Boolean).join(' · ');
          return <li key={item.key}>
            <img src={item.image} width="76" height="84" alt="" />
            <div className="shop-line-details"><h3>{item.title[lang]}</h3>
              {item.option && <span>{fr ? 'Taille' : 'Size'} {item.option}</span>}
              <span>{formatPrice(item.sampleUnitCents, lang)} / {item.unit[lang]}</span>
            </div>
            <strong className="shop-line-total">{formatPrice(item.qty * item.sampleUnitCents, lang)}</strong>
            <div className="shop-line-actions"><ShopQuantity value={item.qty} onChange={qty => quantity(item.key, qty)} name={name} lang={lang} />
              <button type="button" className="shop-remove" aria-label={(fr ? 'Retirer' : 'Remove') + ' · ' + name} onClick={() => quantity(item.key, 0)}>{fr ? 'Retirer' : 'Remove'}</button>
            </div>
          </li>;
        })}</ul>
        <footer><div><strong>{fr ? 'Total estimé' : 'Estimated total'}</strong><strong>{formatPrice(total, lang)}</strong></div>
          <p>{fr ? 'La ferme confirmera le prix et la disponibilité. Aucun paiement aujourd’hui.' : 'The farm will confirm pricing and availability. No payment today.'}</p>
          <Link className="shop-checkout-button primary-order-button" to="/products/checkout" onClick={close}>{fr ? 'Revoir ma demande' : 'Review order request'} →</Link>
        </footer>
      </> : <div className="shop-empty"><p>{fr ? 'Votre panier de produits est vide.' : 'Your product cart is empty.'}</p>
        {location.pathname === '/order' || location.pathname === '/checkout' ? <p>{fr ? 'Votre réservation se poursuit dans la section Animaux vivants.' : 'Your reservation continues in Live Animals.'}</p> : null}
        <Link to="/products" className="shop-checkout-button primary-order-button" onClick={close}>{fr ? 'Voir la boutique' : 'Browse the farm shop'}</Link></div>}
    </div>
  </dialog>;
}
