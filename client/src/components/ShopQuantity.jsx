import { useState } from 'react';
import { MAX_QUANTITY } from '../utils/productCart';

export default function ShopQuantity({ value, max = MAX_QUANTITY, onChange, name, lang }) {
  const [draft, setDraft] = useState(null);
  const french = lang === 'fr';
  return <div className="stepper shop-quantity">
    <button type="button" disabled={value <= 1} aria-label={(french ? 'Diminuer' : 'Decrease') + ' · ' + name}
      onClick={() => onChange(value - 1)}>−</button>
    <input type="number" inputMode="numeric" min="1" max={max || 1} step="1" disabled={!max}
      aria-label={(french ? 'Quantité' : 'Quantity') + ' · ' + name}
      value={draft ?? value}
      onFocus={event => event.target.select()}
      onChange={event => {
        const raw = event.target.value;
        setDraft(raw);
        if (event.target.validity.valid && raw !== '') onChange(Number(raw));
      }}
      onBlur={() => {
        if (draft !== null && draft !== '' && Number.isFinite(Number(draft))) {
          onChange(Math.max(1, Math.min(max, Math.trunc(Number(draft)))));
        }
        setDraft(null);
      }}
      onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }} />
    <button type="button" disabled={value >= max} aria-label={(french ? 'Augmenter' : 'Increase') + ' · ' + name}
      onClick={() => onChange(value + 1)}>+</button>
  </div>;
}
