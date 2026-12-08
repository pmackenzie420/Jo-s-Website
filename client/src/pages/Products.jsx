import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { products, cartItems, CART_KEY, lineKey, readCart } from '../utils/productCart';
import '../styles/pages/Products.css';

const labels = {
  fr: {
    title: 'La boutique', intro: 'Viandes fraîches et articles de la ferme.', all: 'Tout voir',
    meat: 'Viandes fraîches', merch: 'Articles de la ferme',
    meatNote: 'Ramassage sur rendez-vous à Bristol ou à Hemmingford.',
    merchNote: 'Livraison ou ramassage à convenir avec la ferme.',
    sample: 'Aperçu de la boutique · Prix indicatifs en $ CA', cart: 'Panier', close: 'Fermer',
    add: 'Ajouter', added: 'Ajouté au panier', size: 'Taille', qty: 'Quantité', remove: 'Retirer',
    empty: 'Votre panier est vide.', browse: 'Continuer mes achats', subtotal: 'Sous-total estimé',
    review: 'Revoir la demande', terms: 'La ferme confirmera le prix et la disponibilité. Aucun paiement aujourd’hui.',
    categories: 'Rayons'
  },
  en: {
    title: 'The farm shop', intro: 'Fresh meat and goods from the farm.', all: 'All products',
    meat: 'Fresh meat', merch: 'Farm goods',
    meatNote: 'Pick up in Bristol or Hemmingford on a scheduled farm pickup day.',
    merchNote: 'Shipping or pickup by arrangement with the farm.',
    sample: 'Shop preview · Indicative prices in CAD', cart: 'Cart', close: 'Close',
    add: 'Add to cart', added: 'Added to cart', size: 'Size', qty: 'Quantity', remove: 'Remove',
    empty: 'Your cart is empty.', browse: 'Continue shopping', subtotal: 'Estimated subtotal',
    review: 'Review request', terms: 'The farm will confirm pricing and availability. No payment today.',
    categories: 'Departments'
  }
};

function ProductTile({ product, lang, money, add, t }) {
  const [size, setSize] = useState('');
  return (
    <article className="farm-tile">
      <img src={product.image} alt={product.title[lang]} width="800" height="800" loading={product.category === 'meat' ? 'eager' : 'lazy'} />
      <div className="farm-tile-heading">
        <h3>{product.title[lang]}</h3>
        <div className="farm-price">{money(product.sampleUnitCents)} <small>/ {product.unit[lang]}</small></div>
      </div>
      <p>{product.description[lang]}</p>
      <div className="farm-tile-actions">
        {product.options && <select aria-label={t.size + ' · ' + product.title[lang]} value={size} onChange={e => setSize(e.target.value)}>
          <option value="">{t.size}</option>
          {product.options.en.map((value, i) => <option key={value} value={value}>{product.options[lang][i]}</option>)}
        </select>}
        <button type="button" disabled={!!product.options && !size} onClick={() => add(product, size)}>
          <span aria-hidden="true">＋</span> {t.add}
        </button>
      </div>
    </article>
  );
}

export default function Products({ lang }) {
  const t = labels[lang];
  const [category, setCategory] = useState('all');
  const [cart, setCart] = useState(readCart);
  const [notice, setNotice] = useState('');
  const drawer = useRef(null);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  const items = cartItems(cart, lang);
  const count = items.reduce((sum, item) => sum + item.qty, 0);
  const total = items.reduce((sum, item) => sum + item.qty * item.sampleUnitCents, 0);
  const format = new Intl.NumberFormat(lang + '-CA', { style: 'currency', currency: 'CAD' });
  const money = cents => format.format(cents / 100);
  function save(next) {
    sessionStorage.setItem(CART_KEY, JSON.stringify(next));
    setCart(next);
  }
  function add(product, option) {
    const key = lineKey(product.sku, option);
    save({ ...cart, [key]: { sku: product.sku, option, qty: Math.min(99, (cart[key]?.qty || 0) + 1) } });
    clearTimeout(timer.current);
    setNotice(product.title[lang]);
    timer.current = setTimeout(() => setNotice(''), 3500);
  }
  function quantity(key, qty) {
    const next = { ...cart };
    if (qty > 0) next[key] = { ...cart[key], qty: Math.min(99, qty) };
    else delete next[key];
    save(next);
  }
  function openCart() {
    setNotice('');
    drawer.current.showModal();
  }

  return <main className="farm-store">
    <header className="farm-masthead">
      <div><h1>{t.title}</h1><p>{t.intro}</p></div>
      <button className="farm-cart-button" onClick={openCart} aria-haspopup="dialog">{t.cart} <b>{count}</b></button>
    </header>
    <div className="farm-toolbar">
      <nav aria-label={t.categories}>
        {['all', 'meat', 'merch'].map(key => <button key={key} aria-pressed={category === key} onClick={() => setCategory(key)}>{t[key]}</button>)}
      </nav>
      <small>{t.sample}</small>
    </div>
    {['meat', 'merch'].filter(key => category === 'all' || category === key).map(key => (
      <section key={key} className="farm-department">
        <header><h2>{t[key]}</h2><p>{t[key + 'Note']}</p></header>
        <div className="farm-grid">{products.filter(p => p.category === key).map(product => (
          <ProductTile key={product.sku} {...{ product, lang, money, add, t }} />
        ))}</div>
      </section>
    ))}
    <div role="status" className="farm-status">{notice && <div>{t.added} · {notice} <button onClick={openCart}>{t.cart} ({count}) →</button></div>}</div>
    {count > 0 && <button className="farm-mobile-cart" onClick={openCart}>{t.cart} ({count}) <strong>{money(total)} →</strong></button>}
    <dialog ref={drawer} aria-labelledby="cart-title" className="farm-drawer" onClick={e => { if (e.target === drawer.current && e.clientX < drawer.current.getBoundingClientRect().left) drawer.current.close(); }}>
      <div className="farm-drawer-body">
        <header><h2 id="cart-title">{t.cart} <small>({count})</small></h2><button autoFocus onClick={() => drawer.current.close()} aria-label={t.close}>×</button></header>
        {items.length ? <>
          <ul>{items.map(item => <li key={item.key}>
            <img src={item.image} alt="" width="80" height="80" />
            <div><h3>{item.title[lang]}</h3><small>{item.option && t.size + ' ' + item.option + ' · '}{money(item.sampleUnitCents)} / {item.unit[lang]}</small>
              <div className="farm-quantity">
                <button aria-label={'− ' + item.title[lang]} onClick={() => quantity(item.key, item.qty - 1)}>−</button>
                <input aria-label={t.qty + ' · ' + item.title[lang]} type="number" min="1" max="99" value={item.qty} onChange={e => { if (e.target.value) quantity(item.key, Math.floor(Number(e.target.value))); }} />
                <button disabled={item.qty >= 99} aria-label={'+ ' + item.title[lang]} onClick={() => quantity(item.key, item.qty + 1)}>+</button>
              </div>
            </div>
            <div className="farm-line-total"><strong>{money(item.sampleUnitCents * item.qty)}</strong><button onClick={() => quantity(item.key, 0)}>{t.remove}</button></div>
          </li>)}</ul>
          <footer><div><b>{t.subtotal}</b><strong>{money(total)}</strong></div><p>{t.terms}</p><Link to="/products/checkout" className="shop-checkout-button">{t.review} →</Link></footer>
        </> : <div className="farm-empty"><p>{t.empty}</p><button onClick={() => drawer.current.close()}>{t.browse}</button></div>}
      </div>
    </dialog>
  </main>;
}
