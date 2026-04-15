import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import '../../styles/pages/FaqPage.css';

export default function FaqPage({ title, subtitle, contactLabel, categories }) {
  const faqId = useId();
  const [openItem, setOpenItem] = useState(null);

  const toggle = (key) => {
    setOpenItem((prev) => (prev === key ? null : key));
  };

  return (
    <main className="faqp-page">
      <div className="faqp-hero">
        <h1 className="faqp-title">{title}</h1>
        {subtitle && (
          <p className="faqp-subtitle">
            {subtitle}{' '}
            <Link to="/contact" className="faqp-contact-link">
              {contactLabel}
            </Link>
          </p>
        )}
      </div>

      <div className="faqp-body">
        {categories.map((cat, ci) => (
          <section key={ci} className="faqp-section">
            <h2 className="faqp-section-title">{cat.title}</h2>
            <div className="faqp-items">
              {cat.items.map((item, ii) => {
                const key = `${ci}-${ii}`;
                const isOpen = openItem === key;
                const questionId = `${faqId}-question-${key}`;
                const answerId = `${faqId}-answer-${key}`;
                return (
                  <div key={key} className={`faqp-item${isOpen ? ' open' : ''}`}>
                    <button
                      type="button"
                      id={questionId}
                      className="faqp-question"
                      onClick={() => toggle(key)}
                      aria-expanded={isOpen}
                      aria-controls={answerId}
                    >
                      <span className="faqp-question-text">{item.q}</span>
                      <span className="faqp-chevron" aria-hidden="true" />
                    </button>
                    <div
                      id={answerId}
                      className="faqp-answer-panel"
                      role="region"
                      aria-labelledby={questionId}
                      aria-hidden={!isOpen}
                    >
                      <div className="faqp-answer-inner">
                        <p className="faqp-answer">{item.a}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
