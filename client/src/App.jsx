import usePricingRules from './hooks/usePricingRules';
import DesktopApp from './apps/DesktopApp';

export default function App() {
  usePricingRules();
  return <DesktopApp />;
}
