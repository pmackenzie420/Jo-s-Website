import { useEffect, useMemo, useRef, useState } from 'react';
import DEFAULT_PRICING_RULES from '../../../../shared/pricing-rules.json';
import { setPricingRules as setPublicPricingRules } from '../../utils/catalog';
import { fetchAdminPricingRules, updateAdminPricingRules } from '../admin-api';
import { t } from '../admin-i18n';

const CATEGORY_LABELS = {
  layer: { en: 'Laying hens', fr: 'Poules pondeuses' },
  meat: { en: 'Broiler chicks', fr: 'Poussins à chair' },
  lamb: { en: 'Lambs', fr: 'Agneaux' }
};

const clone = (value) => JSON.parse(JSON.stringify(value));
const formatPrice = (unitCents) => (Number(unitCents || 0) / 100).toFixed(2);

const getTierLabel = (tiers, minQty, language) => {
  const higherMin = tiers
    .map((tier) => Number(tier.minQty))
    .filter((min) => min > Number(minQty))
    .sort((a, b) => a - b)[0];
  const from = new Intl.NumberFormat(language === 'fr' ? 'fr-CA' : 'en-CA').format(Number(minQty));
  if (!higherMin) return `${from}+`;
  const to = new Intl.NumberFormat(language === 'fr' ? 'fr-CA' : 'en-CA').format(higherMin - 1);
  return `${from}–${to}`;
};

export default function AdminPricingPage({ adminLanguage }) {
  const [rules, setRules] = useState(null);
  const [savedRules, setSavedRules] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [apiAvailable, setApiAvailable] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const isFrench = adminLanguage === 'fr';
  const languageRef = useRef(adminLanguage);
  languageRef.current = adminLanguage;

  const hasChanges = useMemo(
    () => rules && savedRules && JSON.stringify(rules) !== JSON.stringify(savedRules),
    [rules, savedRules]
  );

  useEffect(() => {
    let active = true;
    fetchAdminPricingRules()
      .then(({ data }) => {
        if (!active) return;
        setRules(data);
        setSavedRules(clone(data));
      })
      .catch(() => {
        if (active) {
          const fallbackRules = clone(DEFAULT_PRICING_RULES);
          setRules(fallbackRules);
          setSavedRules(clone(fallbackRules));
          setApiAvailable(false);
          setError(t('pricing.previewReadOnly', languageRef.current));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const updateTier = (categoryKey, tierIndex, field, value) => {
    setRules((current) => {
      if (!current) return current;
      const next = clone(current);
      const category = next.categories.find((item) => item.key === categoryKey);
      if (!category) return current;
      category.tiers[tierIndex][field] = field === 'unitCents'
        ? Math.round(Number(value) * 100)
        : value;
      return next;
    });
    setMessage('');
  };

  const addTier = (categoryKey) => {
    setRules((current) => {
      if (!current) return current;
      const next = clone(current);
      const category = next.categories.find((item) => item.key === categoryKey);
      if (!category) return current;
      const maximum = Math.max(...category.tiers.map((tier) => Number(tier.minQty) || 0));
      const currentTopTier = category.tiers.find((tier) => Number(tier.minQty) === maximum);
      category.tiers.push({
        minQty: maximum + (categoryKey === 'layer' ? 50 : 1),
        unitCents: Number(currentTopTier?.unitCents) || 1
      });
      category.tiers.sort((a, b) => Number(b.minQty) - Number(a.minQty));
      return next;
    });
    setMessage('');
  };

  const removeTier = (categoryKey, tierIndex) => {
    setRules((current) => {
      const next = clone(current);
      const category = next.categories.find((item) => item.key === categoryKey);
      if (category?.tiers.length > 1) category.tiers.splice(tierIndex, 1);
      return next;
    });
    setMessage('');
  };

  const save = async () => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const { data } = await updateAdminPricingRules(rules);
      setPublicPricingRules(data.rules);
      setRules(data.rules);
      setSavedRules(clone(data.rules));
      setMessage(t('pricing.saved', adminLanguage));
    } catch (saveError) {
      setError(saveError?.response?.data?.error || t('pricing.saveError', adminLanguage));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="admin-panel">{t('pricing.loading', adminLanguage)}</div>;
  if (!rules) return <div className="admin-panel" role="alert">{error}</div>;

  return (
    <div className="admin-stack admin-pricing">
      <section className="pickup-day">
        <div className="pickup-location-header">
          <div>
            <h2 className="admin-page-title">{t('pricing.title', adminLanguage)}</h2>
            <p className="admin-page-subtitle">{t('pricing.note', adminLanguage)}</p>
          </div>
        </div>
      </section>

      {rules.categories.map((category) => (
        <section className="pickup-day" key={category.key}>
          <div className="pickup-location-header">
            <h3 className="pickup-location-title">
              {CATEGORY_LABELS[category.key]?.[isFrench ? 'fr' : 'en'] || category.key}
            </h3>
            <button className="admin-button ghost small" type="button" onClick={() => addTier(category.key)}>
              {t('pricing.addTier', adminLanguage)}
            </button>
          </div>
          <div className="admin-stack pricing-tiers">
            {[...category.tiers]
              .sort((a, b) => Number(b.minQty) - Number(a.minQty))
              .map((tier) => {
                const tierIndex = category.tiers.indexOf(tier);
                return (
                  <div className="pricing-tier-row" key={`${category.key}-${tierIndex}`}>
                    <div className="pricing-tier-range">
                      <span>{t('pricing.publicLabel', adminLanguage)}</span>
                      <strong>{getTierLabel(category.tiers, tier.minQty, adminLanguage)}</strong>
                    </div>
                    <label className="pricing-tier-field">
                      <span>{t('pricing.minimumQuantity', adminLanguage)}</span>
                      <input
                        className="admin-input"
                        type="number"
                        min="1"
                        step="1"
                        value={tier.minQty}
                        onChange={(event) => updateTier(category.key, tierIndex, 'minQty', event.target.value)}
                      />
                    </label>
                    <label className="pricing-tier-field">
                      <span>{t('pricing.unitPrice', adminLanguage)}</span>
                      <div className="pricing-price-input">
                        <span>$</span>
                        <input
                          className="admin-input"
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={formatPrice(tier.unitCents)}
                          onChange={(event) => updateTier(category.key, tierIndex, 'unitCents', event.target.value)}
                        />
                      </div>
                    </label>
                    <button
                      className="admin-button ghost danger small"
                      type="button"
                      disabled={category.tiers.length <= 1}
                      onClick={() => removeTier(category.key, tierIndex)}
                      aria-label={t('pricing.removeTier', adminLanguage)}
                    >
                      {t('btn.delete', adminLanguage)}
                    </button>
                  </div>
                );
              })}
          </div>
        </section>
      ))}

      {(message || error) && <div className={error ? 'admin-error' : 'admin-success'} role={error ? 'alert' : 'status'}>{error || message}</div>}
      <div className="pricing-save-row">
        <button className="admin-button" type="button" disabled={!apiAvailable || !hasChanges || saving} onClick={save}>
          {saving ? t('pricing.saving', adminLanguage) : t('pricing.save', adminLanguage)}
        </button>
      </div>
    </div>
  );
}
