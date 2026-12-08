import catalogue from '../../../shared/products-catalog.json';

export const CART_KEY = 'farm-product-cart-v1';
export const products = catalogue.products;
export const lineKey = (sku, size) => size ? [sku, size].join(':') : sku;

export function readCart() {
  try {
    const result = {};
    for (const [key, value] of Object.entries(JSON.parse(sessionStorage.getItem(CART_KEY) || '{}'))) {
      const sku = key.split(':')[0];
      const product = products.find(item => item.sku === sku);
      if (!product || !(value?.qty > 0)) continue;
      let option = value.option || '';
      if (product.options && !product.options.en.includes(option)) {
        option = product.options.en[product.options.fr.indexOf(option)] || '';
      }
      result[lineKey(sku, option)] = { sku, option, qty: Math.min(99, Math.floor(value.qty)) };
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
