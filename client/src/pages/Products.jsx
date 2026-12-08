import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PRODUCT_CATALOG from '../../../shared/products-catalog.json';
import '../styles/pages/Products.css';

const CART_KEY = 'farm-product-cart-v1';
const copy = {
  en: {
    title: 'From our farm shop', intro: 'Farm-raised food for your table, plus a little something for chicken people.',
    meat: 'Fresh meat', merch: 'Farm merch', all: 'All products', meatInfo: 'Fresh meat orders are requests for local pickup. Choose a pickup location and date at checkout; the farm will confirm availability.',
    merchInfo: 'Sample designs and prices for now. Shipping, sizes, and final prices will be confirmed with you before your order is accepted.',
    sample: 'SAMPLE LISTING', samplePrice: 'Illustrative price', add: 'Add to cart', added: 'Added', size: 'Size', quantity: 'Quantity', cart: 'Your cart', items: 'items', subtotal: 'Sample subtotal', checkout: 'Continue to order request', empty: 'Your cart is empty.',
    noCharge: 'No payment is collected. These sample products, prices, and images are for preview; your request is confirmed by the farm before anything is charged or prepared.',
    imageAlt: 'Sample product photograph'
  },
  fr: {
    title: 'La boutique de la ferme', intro: 'Des produits de la ferme pour votre table et quelques articles pour les passionnés de poules.',
    meat: 'Viandes fraîches', merch: 'Articles de la ferme', all: 'Tous les produits', meatInfo: 'Les commandes de viande sont des demandes de ramassage local. Choisissez un lieu et une date au paiement; la ferme confirmera la disponibilité.',
    merchInfo: 'Modèles et prix d’exemple pour le moment. La livraison, les tailles et les prix définitifs seront confirmés avant l’acceptation de la commande.',
    sample: 'PRODUIT D’EXEMPLE', samplePrice: 'Prix indicatif', add: 'Ajouter au panier', added: 'Ajouté', size: 'Taille', quantity: 'Quantité', cart: 'Votre panier', items: 'articles', subtotal: 'Sous-total indicatif', checkout: 'Continuer la demande', empty: 'Votre panier est vide.',
    noCharge: 'Aucun paiement n’est prélevé. Ces produits, prix et images sont des exemples; la ferme confirmera votre demande avant toute facturation ou préparation.',
    imageAlt: 'Photo de produit d’exemple'
  }
};

const readCart = () => {
  try { return JSON.parse(sessionStorage.getItem(CART_KEY) || '{}'); } catch { return {}; }
};

export default function Products({ lang }) {
  const t = copy[lang] || copy.fr;
  const [category, setCategory] = useState('all');
  const [cart, setCart] = useState(readCart);
  const [sizes, setSizes] = useState({});
  const [addedSku, setAddedSku] = useState('');
  const products = PRODUCT_CATALOG.products.filter((product) => category === 'all' || product.category === category);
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
        <span className="products-eyebrow">LES FERMES SOULARD</span>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
      </header>
      <div className="products-shop-layout">
        <div className="products-shop-main">
          <nav className="products-filters" aria-label={lang === 'en' ? 'Product categories' : 'Catégories de produits'}>
            {['all', 'meat', 'merch'].map((key) => (
              <button key={key} className={category === key ? 'is-active' : ''} type="button" onClick={() => setCategory(key)}>
                {key === 'all' ? t.all : t[key]}
              </button>
            ))}
          </nav>
          {category !== 'merch' && <aside className="products-info-note">{t.meatInfo}</aside>}
          {category !== 'meat' && <aside className="products-info-note products-info-note--merch">{t.merchInfo}</aside>}
          <div className="products-grid">
            {products.map((product) => (
              <article className="shop-product-card" key={product.sku}>
                <div className="shop-product-photo-wrap">
                  <img src={product.image} alt={t.imageAlt} className="shop-product-photo" loading="lazy" />
                  <span className="shop-product-badge">{t.sample}</span>
                </div>
                <div className="shop-product-body">
                  <span className="shop-product-category">{t[product.category]}</span>
                  <h2>{product.title[lang] || product.title.en}</h2>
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
                  <div className="shop-product-price">
                    <strong>${(product.sampleUnitCents / 100).toFixed(2)}</strong>
                    <span>/ {product.unit[lang] || product.unit.en} · {t.samplePrice}</span>
                  </div>
                  <button className="shop-add-button" type="button" onClick={() => add(product)} disabled={Boolean(product.options && !sizes[product.sku])}>
                    {addedSku === product.sku ? t.added : t.add}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
        <aside className="shop-cart" aria-label={t.cart}>
          <div className="shop-cart-heading"><h2>{t.cart}</h2><span>{count} {t.items}</span></div>
          {cartItems.length === 0 ? <p className="shop-cart-empty">{t.empty}</p> : (
            <>
              <div className="shop-cart-lines">
                {cartItems.map((item) => (
                  <div className="shop-cart-line" key={item.sku}>
                    <img src={item.image} alt="" />
                    <div className="shop-cart-line-info">
                      <strong>{item.title[lang] || item.title.en}</strong>
                      {item.option && <small>{t.size}: {item.option}</small>}
                      <small>${(item.sampleUnitCents / 100).toFixed(2)} ×</small>
                      <input aria-label={`${t.quantity}: ${item.title[lang] || item.title.en}`} type="number" min="0" max="99" value={item.qty} onChange={(event) => changeQty(item.sku, event.target.value)} />
                    </div>
                    <strong>${(item.lineCents / 100).toFixed(2)}</strong>
                  </div>
                ))}
              </div>
              <div className="shop-cart-subtotal"><span>{t.subtotal}</span><strong>${(subtotal / 100).toFixed(2)}</strong></div>
              <p className="shop-cart-disclaimer">{t.noCharge}</p>
              <Link className="shop-checkout-button" to="/products/checkout">{t.checkout}</Link>
            </>
          )}
        </aside>
      </div>
    </main>
  );
}
