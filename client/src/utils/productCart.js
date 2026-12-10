import catalogue from '../../../shared/products-catalog.json';

export const CART_KEY = 'farm-product-cart-v1';
export const MAX_QUANTITY = 99;
export const products = catalogue.products;
export const lineKey = (sku, size) => size ? [sku, size].join(':') : sku;

export function readCart() {
  try {
    const result = {};
    for (const [key, value] of Object.entries(JSON.parse(sessionStorage.getItem(CART_KEY) || '{}'))) {
      const sku = key.split(':')[0];
      const product = products.find(item => item.sku === sku);
      const qty = Number(value?.qty);
      if (!product || !Number.isInteger(qty) || qty < 1) continue;
      let option = value.option || '';
      if (product.options && !product.options.en.includes(option)) {
        option = product.options.en[product.options.fr.indexOf(option)] || '';
      }
      if (product.options && !option) continue;
      if (!product.options) option = '';
      result[lineKey(sku, option)] = { sku, option, qty: Math.min(MAX_QUANTITY, qty) };
    }
    return result;
  } catch { return {}; }
}

export function cartItems(cart, lang) {
  return Object.entries(cart).map(([key, line]) => {
    const product = products.find(item => item.sku === line.sku);
    const option = product.options?.[lang][product.options.en.indexOf(line.option)] || line.option;
    return { ...product, ...line, option, key };
  });
}

export function formatPrice(cents, lang) {
  return (cents / 100).toLocaleString(lang + '-CA', { style: 'currency', currency: 'CAD' });
}
