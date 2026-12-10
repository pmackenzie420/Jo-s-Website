import { useEffect, useState } from 'react';
import { CART_KEY, lineKey, MAX_QUANTITY, readCart } from '../utils/productCart';

export default function useProductCart() {
  const [cart, setCart] = useState(readCart);

  useEffect(() => {
    try {
      if (Object.keys(cart).length) sessionStorage.setItem(CART_KEY, JSON.stringify(cart));
      else sessionStorage.removeItem(CART_KEY);
    } catch { /* Keep the cart usable when browser storage is unavailable. */ }
  }, [cart]);

  function add(product, option, amount) {
    const key = lineKey(product.sku, option);
    setCart(current => ({
      ...current,
      [key]: { sku: product.sku, option, qty: Math.min(MAX_QUANTITY, (current[key]?.qty || 0) + amount) }
    }));
  }

  function quantity(key, qty) {
    setCart(current => {
      if (!current[key]) return current;
      const next = { ...current };
      if (qty === 0) delete next[key];
      else next[key] = { ...current[key], qty };
      return next;
    });
  }

  function completeRequest(submitted) {
    setCart(current => {
      const next = { ...current };
      for (const { key, qty } of submitted) {
        if (!next[key]) continue;
        const remaining = next[key].qty - qty;
        if (remaining <= 0) delete next[key];
        else next[key] = { ...next[key], qty: remaining };
      }
      return next;
    });
  }

  return { cart, add, quantity, completeRequest };
}
