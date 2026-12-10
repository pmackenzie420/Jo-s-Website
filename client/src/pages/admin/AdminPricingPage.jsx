import { useEffect, useState } from 'react';
import DEFAULT_PRICING_RULES from '../../../../shared/pricing-rules.json';
import { setPricingRules as setPublicPricingRules } from '../../utils/catalog';
import { fetchAdminPricingRules, updateAdminPricingRules } from '../admin-api';
import { t } from '../admin-i18n';

const CATEGORY_LABELS = {
  layer: { en: 'Laying hens', fr: 'Poules pondeuses' },
  meat: { en: 'Broiler chicks', fr: 'Poussins à chair' },
  lamb: { en: 'Lambs', fr: 'Agneaux' }
};

const formatPrice = (cents, lang) => (cents / 100).toFixed(2).replace('.', lang === 'fr' ? ',' : '.');

const parsePrice = (value) => {
  const amount = value.trim().replace(',', '.');
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(amount)) return null;
  const cents = Math.round(Number(amount) * 100);
  return cents >= 1 && cents <= 10_000_000 ? cents : null;
};

export default function AdminPricingPage({ adminLanguage }) {
  const [rules, setRules] = useState(null);
  const [priceEdits, setPriceEdits] = useState({});
  const [saving, setSaving] = useState(false);
  const [apiAvailable, setApiAvailable] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const labels = new Intl.NumberFormat(adminLanguage === 'fr' ? 'fr-CA' : 'en-CA');

  useEffect(() => {
    let active = true;
    fetchAdminPricingRules()
      .then(({ data }) => {
        if (active) setRules(data);
      })
      .catch(() => {
        if (!active) return;
        setRules(DEFAULT_PRICING_RULES);
        setApiAvailable(false);
      });
    return () => { active = false; };
  }, []);

  if (!rules) return <div className="admin-panel">{t('pricing.loading', adminLanguage)}</div>;

  const hasInvalidPrice = Object.values(priceEdits).some(value => parsePrice(value) === null);
  const hasChanges = rules.categories.some(category => category.tiers.some(tier => {
    const edit = priceEdits[`${category.key}:${tier.minQty}`];
    return edit !== undefined && parsePrice(edit) !== tier.unitCents;
  }));

  const save = async (event) => {
    event.preventDefault();
    if (!apiAvailable || saving || !hasChanges || hasInvalidPrice) return;

    const updatedRules = {
      ...rules,
      categories: rules.categories.map(category => ({
        ...category,
        tiers: category.tiers.map(tier => {
          const edit = priceEdits[`${category.key}:${tier.minQty}`];
          return edit === undefined ? tier : { ...tier, unitCents: parsePrice(edit) };
        })
      }))
    };

    setSaving(true);
    setError('');
    setMessage('');
    try {
      const { data } = await updateAdminPricingRules(updatedRules);
      setPublicPricingRules(data.rules);
      setRules(data.rules);
      setPriceEdits({});
      setMessage(t('pricing.saved', adminLanguage));
    } catch (saveError) {
      setError(saveError?.response?.data?.error || t('pricing.saveError', adminLanguage));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="admin-stack admin-pricing" onSubmit={save}>
      <h2 className="admin-page-title">{t('pricing.title', adminLanguage)}</h2>

      {rules.categories.map((category) => {
        const categoryLabel = CATEGORY_LABELS[category.key]?.[adminLanguage] || category.key;
        const tiers = [...category.tiers].sort((a, b) => b.minQty - a.minQty);
        return (
          <section className="pickup-day" key={category.key}>
            <div className="pickup-location-header">
              <h3 className="pickup-location-title">{categoryLabel}</h3>
            </div>
            <div className="pricing-tiers">
              {tiers.map((tier, index) => {
                const key = `${category.key}:${tier.minQty}`;
                const min = labels.format(tier.minQty);
                const range = index ? `${min}–${labels.format(tiers[index - 1].minQty - 1)}` : `${min}+`;
                const edit = priceEdits[key];
                return (
                  <div className="pricing-tier-row" key={key}>
                    <div className="pricing-tier-range">
                      <span>{t('pricing.publicLabel', adminLanguage)}</span>
                      <strong>{range}</strong>
                    </div>
                    <label className="pricing-tier-field">
                      <span>{t('pricing.unitPrice', adminLanguage)}</span>
                      <div className="pricing-price-input">
                        <span aria-hidden="true">$</span>
                        <input
                          className="admin-input"
                          type="text"
                          inputMode="decimal"
                          aria-label={`${t('pricing.unitPrice', adminLanguage)} · ${categoryLabel} · ${range}`}
                          aria-invalid={edit !== undefined && parsePrice(edit) === null ? true : undefined}
                          value={edit ?? formatPrice(tier.unitCents, adminLanguage)}
                          readOnly={!apiAvailable || saving}
                          onChange={(event) => {
                            const value = event.target.value;
                            setPriceEdits(current => ({ ...current, [key]: value }));
                            setMessage('');
                            setError('');
                          }}
                        />
                      </div>
                    </label>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      {!apiAvailable && <p className="admin-error" role="status">{t('pricing.previewReadOnly', adminLanguage)}</p>}
      {hasInvalidPrice && <p className="admin-error" role="alert">{t('pricing.invalidPrice', adminLanguage)}</p>}
      {(message || error) && <div className={error ? 'admin-error' : 'admin-success'} role={error ? 'alert' : 'status'}>{error || message}</div>}
      <div className="pricing-save-row">
        <button className="admin-button" type="submit" disabled={!apiAvailable || !hasChanges || hasInvalidPrice || saving}>
          {saving ? t('pricing.saving', adminLanguage) : t('pricing.save', adminLanguage)}
        </button>
      </div>
    </form>
  );
}
