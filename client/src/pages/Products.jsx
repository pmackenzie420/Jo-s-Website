import { useLayoutEffect, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { products, lineKey, MAX_QUANTITY, formatPrice } from '../utils/productCart';
import '../styles/components/CategoryTabs.css';
import '../styles/pages/Products.css';

const labels = {
  fr: {
    title: 'Boutique', tabs: { all: 'Tout', meat: 'Viandes', merch: 'Articles promo' }, meat: 'Viandes fraîches', merch: 'Articles promotionnels',
    add: 'Ajouter au panier', inCart: 'dans le panier',
    decrease: 'Réduire la quantité', increase: 'Augmenter la quantité', remove: 'Retirer du panier',
    size: 'Choisir la taille', categories: 'Catégories de produits'
  },
  en: {
    title: 'Farm Shop', tabs: { all: 'All', meat: 'Meats', merch: 'Merch' }, meat: 'Fresh meat', merch: 'Merchandise',
    add: 'Add to cart', inCart: 'in cart',
    decrease: 'Decrease quantity', increase: 'Increase quantity', remove: 'Remove from cart',
    size: 'Choose size', categories: 'Product categories'
  }
};

function ProductTile({ product, lang, cart, add, quantity }) {
  const t = labels[lang];
  const [selectedSize, setSelectedSize] = useState(null);
  const size = selectedSize ?? product.options?.en.find(option => cart[lineKey(product.sku, option)]) ?? '';
  const key = lineKey(product.sku, size);
  const qty = cart[key]?.qty || 0;
  const title = product.title[lang];
  const primaryAction = useRef(null);
  const restoreFocus = useRef(false);

  useLayoutEffect(() => {
    if (restoreFocus.current) {
      primaryAction.current?.focus();
      restoreFocus.current = false;
    }
  }, [qty]);
  return <article className="farm-tile" data-product={product.sku}>
    <img src={product.image} alt={title} width="800" height="800" loading={product.category === 'meat' ? 'eager' : 'lazy'} />
    <div className="farm-tile-heading">
      <h3>{title}</h3>
      <div className="farm-price product-price">{formatPrice(product.sampleUnitCents, lang)} <small>/ {product.unit[lang]}</small></div>
    </div>
    <p>{product.description[lang]}</p>
    <div className="farm-tile-actions">
      {product.options && <select aria-label={t.size + ' · ' + title} value={size}
        onChange={e => setSelectedSize(e.target.value)}>
        <option value="">{t.size}</option>
        {product.options.en.map((value, i) => <option key={value} value={value}>{product.options[lang][i]}</option>)}
      </select>}
      {qty ? (
        <div className="farm-buy-control farm-cart-stepper">
          <button type="button" aria-label={(qty === 1 ? t.remove : t.decrease) + ' · ' + title}
            onClick={event => {
              if (qty === 1) restoreFocus.current = event.detail === 0;
              quantity(key, qty - 1);
            }}>
            {qty === 1 ? (
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v6m4-6v6" />
              </svg>
            ) : '−'}
          </button>
          <span role="status">{qty} {t.inCart}</span>
          <button type="button" aria-label={t.increase + ' · ' + title}
            ref={primaryAction} disabled={qty >= MAX_QUANTITY} onClick={() => add(product, size, 1)}>+</button>
        </div>
      ) : (
        <button type="button" className="farm-buy-control shop-add primary-order-button"
          ref={primaryAction} disabled={!!product.options && !size} aria-label={t.add + ' · ' + title}
          onClick={event => {
            restoreFocus.current = event.detail === 0;
            add(product, size, 1);
          }}>{t.add}</button>
      )}
    </div>
  </article>;
}

export default function Products({ lang }) {
  const t = labels[lang];
  const [category, setCategory] = useState('all');
  const { cart, add, quantity } = useOutletContext();
  return <main className="farm-store page-content">
    <header className="farm-masthead">
      <h1 className="page-title">{t.title}</h1>
      <nav className="category-tabs" aria-label={t.categories}>
        {['all', 'meat', 'merch'].map(key => <button type="button" key={key} aria-pressed={category === key} onClick={() => setCategory(key)}>{t.tabs[key]}</button>)}
      </nav>
    </header>
    {['meat', 'merch'].filter(key => category === 'all' || category === key).map(key =>
      <section key={key} className="farm-department" aria-label={t[key]}>
        {category === 'all' && <h2>{t[key]}</h2>}
        <div className="farm-grid">{products.filter(p => p.category === key).map(product =>
          <ProductTile key={product.sku} product={product} lang={lang} cart={cart} add={add} quantity={quantity} />
        )}</div>
      </section>
    )}
  </main>;
}
