import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PRODUCT_CATALOG from '../../../shared/products-catalog.json';
import '../styles/pages/Products.css';

const CART_KEY = 'farm-product-cart-v1';
const copy = {
  en: {
    title: 'Farm shop', intro: 'Sample catalogue · Prices in Canadian dollars',
    meat: 'Fresh meat', merch: 'Farm goods', all: 'View all',
    meatInfo: 'Choose a pickup date in Hemmingford or Bristol when you send your request.',
    merchInfo: 'Tell us whether you prefer shipping or pickup. We’ll confirm the options with you.',
    add: 'Add to cart', added: 'Added', size: 'Size', quantity: 'Quantity',
    cart: 'Your cart', subtotal: 'Estimated subtotal', checkout: 'Review request',
    empty: 'Your cart is empty.', noCharge: 'We’ll confirm availability and price before payment.'
  },
  fr: {
    title: 'Boutique de la ferme', intro: 'Catalogue d’exemple · Prix en dollars canadiens',
    meat: 'Viandes fraîches', merch: 'Articles de la ferme', all: 'Tout voir',
    meatInfo: 'Choisissez une date de ramassage à Hemmingford ou à Bristol au moment de la demande.',
    merchInfo: 'Indiquez si vous préférez la livraison ou le ramassage. Nous vous confirmerons les options.',
    add: 'Ajouter au panier', added: 'Ajouté', size: 'Taille', quantity: 'Quantité',
    cart: 'Votre panier', subtotal: 'Sous-total estimé', checkout: 'Revoir la demande',
    empty: 'Votre panier est vide.', noCharge: 'Nous confirmerons la disponibilité et le prix avant le paiement.'
  }
};

const sections = [
  { key: 'meat', photo: '/photos/sample-fresh-meat.jpg' },
  { key: 'merch', photo: '/photos/sample-farm-merch.jpg' }
];

const readCart = () => {
  try { return JSON.parse(sessionStorage.getItem(CART_KEY) || '{}'); } catch { return {}; }
};

export default function Products({ lang }) {
  const t = copy[lang] || copy.fr;
  const [category, setCategory] = useState('all');
  const [cart, setCart] = useState(readCart);
  const [sizes, setSizes] = useState({});
  const [addedSku, setAddedSku] = useState('');
  const money = new Intl.NumberFormat(lang === 'fr' ? 'fr-CA' : 'en-CA', {
    style: 'currency', currency: 'CAD'
  });
  const cartItems = useMemo(() => PRODUCT_CATALOG.products
    .filter((product) => Number(cart[product.sku]?.qty) > 0)
    .map((product) => ({ ...product, ...cart[product.sku], lineCents: product.sampleUnitCents * cart[product.sku].qty })), [cart]);
  const count = cartItems.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cartItems.reduce((sum, item) => sum + item.lineCents, 0);

  const add = (product) => {
    const next = { ...cart, [product.sku]: { qty: (Number(cart[product.sku]?.qty) || 0) + 1, option: sizes[product.sku] || '' } };
    setCart(next);
    sessionStorage.setItem(CART_KEY, JSON.stringify(next));
    setAddedSku(product.sku);
    window.setTimeout(() => setAddedSku(''), 1400);
  };

  const changeQty = (sku, qty) => {
    const next = { ...cart, [sku]: { ...cart[sku], qty: Math.max(0, Number(qty) || 0) } };
    if (next[sku].qty === 0) delete next[sku];
    setCart(next);
    sessionStorage.setItem(CART_KEY, JSON.stringify(next));
  };

  return (
    <main className="products-page">
      <header className="products-page-header">
        <a className="shop-cart-jump" href="#shop-cart">{t.cart} ({count}) ↓</a>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
      </header>
      <div className="products-shop-layout">
        <div className="products-shop-main">
          <nav className="products-filters" aria-label={lang === 'en' ? 'Product categories' : 'Catégories de produits'}>
            {['all', 'meat', 'merch'].map((key) => (
              <button key={key} aria-pressed={category === key} className={category === key ? 'is-active' : ''} type="button" onClick={() => setCategory(key)}>
                {key === 'all' ? t.all : t[key]}
              </button>
            ))}
          </nav>
          {sections.filter(({ key }) => category === 'all' || key === category).map(({ key, photo }) => (
            <section className="shop-section" key={key}>
              <div className="shop-section-heading">
                <h2>{t[key]}</h2>
                <p>{t[key + 'Info']}</p>
              </div>
              <div className="shop-spread">
                <img className="shop-section-photo" src={photo} alt="" loading={key === 'meat' ? 'eager' : 'lazy'} />
                <div className="shop-section-list">
                  {PRODUCT_CATALOG.products.filter((product) => product.category === key).map((product) => (
                    <article className="shop-row" key={product.sku}>
                      <div className="shop-row-heading">
                        <h3>{product.title[lang]}</h3>
                        <span>{money.format(product.sampleUnitCents / 100)} / {product.unit[lang]}</span>
                      </div>
                      <p>{product.description[lang] || product.description.en}</p>
                      {product.options && (
                        <label className="shop-product-option">
                          {t.size}
                          <select value={sizes[product.sku] || ''} onChange={(event) => {
                            const option = event.target.value;
                            setSizes((current) => ({ ...current, [product.sku]: option }));
                            if (cart[product.sku]) {
                              const next = { ...cart, [product.sku]: { ...cart[product.sku], option } };
                              setCart(next);
                              sessionStorage.setItem(CART_KEY, JSON.stringify(next));
                            }
                          }}>
                            <option value="">{lang === 'en' ? 'Choose a size' : 'Choisir une taille'}</option>
                            {product.options[lang].map((option) => <option key={option} value={option}>{option}</option>)}
                          </select>
                        </label>
                      )}
                      <button className="shop-add-button" type="button" onClick={() => add(product)} disabled={Boolean(product.options && !sizes[product.sku])}>
                        {addedSku === product.sku ? t.added : t.add}
                      </button>
                    </article>
                  ))}
                </div>
              </div>
            </section>
          ))}
        </div>
        <aside className="shop-cart" id="shop-cart" aria-label={t.cart}>
          <div className="shop-cart-heading"><h2>{t.cart}</h2><span>({count})</span></div>
          {cartItems.length === 0 ? <p className="shop-cart-empty">{t.empty}</p> : (
            <>
              <div className="shop-cart-lines">
                {cartItems.map((item) => (
                  <div className="shop-cart-line" key={item.sku}>
                    <div className="shop-cart-line-info">
                      <strong>{item.title[lang] || item.title.en}</strong>
                      {item.option && <small>{t.size}: {item.option}</small>}
                      <small>{money.format(item.sampleUnitCents / 100)} ×</small>
                      <input aria-label={`${t.quantity}: ${item.title[lang] || item.title.en}`} type="number" min="0" max="99" value={item.qty} onChange={(event) => changeQty(item.sku, event.target.value)} />
                    </div>
                    <strong>{money.format(item.lineCents / 100)}</strong>
                  </div>
                ))}
              </div>
              <div className="shop-cart-subtotal"><span>{t.subtotal}</span><strong>{money.format(subtotal / 100)}</strong></div>
              <p className="shop-cart-disclaimer">{t.noCharge}</p>
              <Link className="shop-checkout-button" to="/products/checkout">{t.checkout}</Link>
            </>
          )}
        </aside>
      </div>
    </main>
  );
}
