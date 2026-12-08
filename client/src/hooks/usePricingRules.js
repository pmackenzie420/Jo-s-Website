import { useSyncExternalStore } from 'react';
import { getPricingRules, subscribeToPricingRules } from '../utils/catalog';

export default function usePricingRules() {
  return useSyncExternalStore(subscribeToPricingRules, getPricingRules, getPricingRules);
}
