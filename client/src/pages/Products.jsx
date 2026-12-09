import { useEffect, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import ShopQuantity from '../components/ShopQuantity';
import { products, lineKey, MAX_QUANTITY, formatPrice } from '../utils/productCart';
import '../styles/pages/Products.css';

const labels = {
  fr: {
    title: 'Boutique', all: 'Tous les produits', meat: 'Viandes fraîches', merch: 'Articles de la ferme',
    sample: 'Aperçu · Prix indicatifs en $ CA', add: 'Ajouter au panier', added: 'Ajouté au panier',
    size: 'Choisir la taille', limit: 'Limite atteinte', categories: 'Catégories de produits'
  },
  en: {
    title: 'Farm Shop', all: 'All products', meat: 'Fresh meat', merch: 'Farm goods',
    sample: 'Preview · Sample prices in CAD', add: 'Add to cart', added: 'Added to cart',
    size: 'Choose size', limit: 'Limit reached', categories: 'Product categories'
  }
};

function ProductTile({ product, lang, cart, add }) {
  const t = labels[lang];
  const [size, setSize] = useState('');
  const [requested, setRequested] = useState(1);
  const [added, setAdded] = useState(0);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  const remaining = MAX_QUANTITY - (cart[lineKey(product.sku, size)]?.qty || 0);
  const qty = Math.min(requested, remaining);
  const title = product.title[lang];
  return <article className="farm-tile">
    <img src={product.image} alt={title} width="800" height="800" loading={product.category === 'meat' ? 'eager' : 'lazy'} />
    <div className="farm-tile-heading">
      <h3>{title}</h3>
      <div className="farm-price product-price">{formatPrice(product.sampleUnitCents, lang)} <small>/ {product.unit[lang]}</small></div>
    </div>
    <p>{product.description[lang]}</p>
    <div className="farm-tile-actions">
      {product.options && <select aria-label={t.size + ' · ' + title} value={size}
        onChange={e => { setSize(e.target.value); setAdded(0); }}>
        <option value="">{t.size}</option>
        {product.options.en.map((value, i) => <option key={value} value={value}>{product.options[lang][i]}</option>)}
      </select>}
      <div className="farm-buy-row">
        <ShopQuantity value={qty} max={remaining} lang={lang} name={title} onChange={value => { setRequested(value); setAdded(0); }} />
        <button type="button" className="shop-add primary-order-button" disabled={!remaining || (!!product.options && !size)}
          aria-label={t.add + ' · ' + title} onClick={() => {
            add(product, size, qty);
            setAdded(qty);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => setAdded(0), 2000);
          }}>{added ? '✓ ' + t.added : remaining ? t.add : t.limit}</button>
      </div>
      <span className="farm-announcement" role="status">{added > 0 && `${t.added} · ${added} × ${title}`}</span>
    </div>
  </article>;
}

export default function Products({ lang }) {
  const t = labels[lang];
  const [category, setCategory] = useState('all');
  const { cart, add } = useOutletContext();
  return <main className="farm-store page-content">
    <header className="farm-masthead">
      <h1 className="page-title">{t.title}</h1>
      <nav aria-label={t.categories}>
        {['all', 'meat', 'merch'].map(key => <button type="button" key={key} aria-pressed={category === key} onClick={() => setCategory(key)}>{t[key]}</button>)}
      </nav>
      <small>{t.sample}</small>
    </header>
    {['meat', 'merch'].filter(key => category === 'all' || category === key).map(key =>
      <section key={key} className="farm-department" aria-label={t[key]}>
        <h2 className={category === 'all' ? undefined : 'farm-announcement'}>{t[key]}</h2>
        <div className="farm-grid">{products.filter(p => p.category === key).map(product =>
          <ProductTile key={product.sku} product={product} lang={lang} cart={cart} add={add} />
        )}</div>
      </section>
    )}
  </main>;
}
