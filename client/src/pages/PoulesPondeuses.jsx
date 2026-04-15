import { useState } from 'react';
import '../styles/pages/PoulesPondeuses.css';

const COPY = {
  en: {
    title: 'Laying Hens — FAQ',
    intro: 'Common questions about our laying hens.',
    categories: [
      {
        title: 'The Hens',
        items: [
          {
            q: 'What breeds do you carry?',
            a: 'The breeds we carry can vary from year to year. Call us or send an email to find out what is available this season.'
          },
          {
            q: 'How old are the hens when I pick them up?',
            a: 'The hens are at point-of-lay age, usually around 18 to 20 weeks old — right at the age when they begin producing eggs.'
          },
          {
            q: 'When will they start laying eggs?',
            a: 'Most hens will start laying within a few weeks of arriving home, sometimes sooner. Give them a few days to settle in after the move.'
          },
          {
            q: 'Are the hens vaccinated?',
            a: 'Contact us directly for details on vaccination — we are happy to answer any health questions about the flock before you order.'
          },
          {
            q: 'How are the hens raised?',
            a: 'Contact us for details on how our hens are raised. We are happy to walk you through our practices before you place an order.'
          }
        ]
      },
      {
        title: 'Availability & Ordering',
        items: [
          {
            q: 'When are laying hens available?',
            a: 'Laying hens are typically available in the spring, around April and May. Quantities are limited each year.'
          },
          {
            q: 'What is the minimum order quantity?',
            a: 'We ask that you order a minimum of 3 to 4 hens. Chickens do not do well alone — they need company to stay calm and healthy.'
          },
          {
            q: 'How do I place an order?',
            a: 'You can order directly on this website using the Order Online page, or call us at (819) 770-0070. Both options require a reservation — we do not sell on a walk-in basis.'
          },
          {
            q: 'When should I place my order?',
            a: 'As early as possible. We sell out every season — once reservations are full, we cannot take more orders. Do not wait until spring to reach out.'
          }
        ]
      },
      {
        title: 'Payment & Pickup',
        items: [
          {
            q: 'What payment methods do you accept on-farm?',
            a: 'We accept cash and e-transfer for on-farm pickup. Credit card payment is available when ordering online.'
          },
          {
            q: 'Where do I pick up my order?',
            a: 'Pickup is at our farm: 84 Route 148, Bristol, QC. We will confirm your exact date and time once your order is ready.'
          },
          {
            q: 'Do I need an appointment to come to the farm?',
            a: 'Yes. A reservation is required for all purchases. Please place your order online or call us before coming out — we do not sell without a prior reservation.'
          }
        ]
      },
      {
        title: 'Location & Visit',
        items: [
          {
            q: 'Where is the farm?',
            a: 'We are located at 84 Route 148, Bristol, QC. You can find us on Google Maps by searching Les Fermes Soulard.'
          },
          {
            q: 'What are your hours?',
            a: 'Our hours vary by season. Call us at (819) 770-0070 or send an email to confirm availability before making the trip out.'
          }
        ]
      }
    ]
  },
  fr: {
    title: 'Poules pondeuses — FAQ',
    intro: 'Questions fréquentes sur nos poules pondeuses.',
    categories: [
      {
        title: 'Les poules',
        items: [
          {
            q: "Quelles races offrez-vous?",
            a: "Les races disponibles peuvent varier d'une année à l'autre. Appelez-nous ou envoyez un courriel pour savoir ce qui est offert cette saison."
          },
          {
            q: "Quel âge ont les poules au moment du ramassage?",
            a: "Les poules sont à l'âge de la ponte, généralement entre 18 et 20 semaines — juste au moment où elles commencent à produire des oeufs."
          },
          {
            q: "Quand commenceront-elles à pondre?",
            a: "La plupart des poules commencent à pondre dans les quelques semaines suivant leur arrivée, parfois plus tôt. Laissez-leur quelques jours pour s'adapter après le déplacement."
          },
          {
            q: "Les poules sont-elles vaccinées?",
            a: "Contactez-nous directement pour les détails sur la vaccination — nous répondrons volontiers à vos questions sur la santé du troupeau avant votre commande."
          },
          {
            q: "Comment les poules sont-elles élevées?",
            a: "Contactez-nous pour en savoir plus sur nos pratiques d'élevage. Nous sommes heureux de vous en parler avant que vous passiez votre commande."
          }
        ]
      },
      {
        title: 'Disponibilité et commande',
        items: [
          {
            q: "Quand les poules pondeuses sont-elles disponibles?",
            a: "Les poules pondeuses sont généralement disponibles au printemps, vers avril et mai. Les quantités sont limitées chaque année."
          },
          {
            q: "Quelle est la quantité minimale à commander?",
            a: "Nous demandons un minimum de 3 à 4 poules. Les poules ne se portent pas bien seules — elles ont besoin de compagnie pour rester calmes et en bonne santé."
          },
          {
            q: "Comment passer une commande?",
            a: "Vous pouvez commander directement sur ce site via la page Commander en ligne, ou nous appeler au (819) 770-0070. Les deux options nécessitent une réservation — nous ne vendons pas sans rendez-vous."
          },
          {
            q: "Quand devrais-je commander?",
            a: "Le plus tôt possible. Nous affichons complet chaque saison — une fois les réservations fermées, nous ne pouvons plus accepter de commandes. N'attendez pas le printemps pour nous contacter."
          }
        ]
      },
      {
        title: 'Paiement et ramassage',
        items: [
          {
            q: "Quels modes de paiement acceptez-vous à la ferme?",
            a: "Nous acceptons l'argent comptant et le virement Interac pour le ramassage à la ferme. Le paiement par carte de crédit est disponible lors de la commande en ligne."
          },
          {
            q: "Où se fait le ramassage?",
            a: "Le ramassage se fait à notre ferme : 84, route 148, Bristol (QC). Nous vous confirmerons la date et l'heure exactes une fois votre commande prête."
          },
          {
            q: "Dois-je prendre rendez-vous pour venir à la ferme?",
            a: "Oui. Une réservation est obligatoire pour tout achat. Veuillez commander en ligne ou nous appeler avant de vous déplacer — nous ne vendons pas sans réservation préalable."
          }
        ]
      },
      {
        title: 'Emplacement et visite',
        items: [
          {
            q: "Où se trouve la ferme?",
            a: "Nous sommes situés au 84, route 148, Bristol (QC). Vous pouvez nous trouver sur Google Maps en cherchant Les Fermes Soulard."
          },
          {
            q: "Quelles sont vos heures d'ouverture?",
            a: "Nos heures varient selon la saison. Appelez-nous au (819) 770-0070 ou envoyez un courriel pour confirmer les disponibilités avant de vous déplacer."
          }
        ]
      }
    ]
  }
};

export default function PoulesPondeuses({ lang }) {
  const copy = lang === 'en' ? COPY.en : COPY.fr;
  const [openItems, setOpenItems] = useState(new Set());

  const toggle = (key) => {
    setOpenItems((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  return (
    <main className="faq-page">
      <div className="faq-hero">
        <h1 className="faq-title">{copy.title}</h1>
        <p className="faq-intro">{copy.intro}</p>
      </div>

      <div className="faq-body">
        {copy.categories.map((cat, ci) => (
          <section key={ci} className="faq-section">
            <h2 className="faq-section-title">{cat.title}</h2>
            <div className="faq-items">
              {cat.items.map((item, ii) => {
                const key = `${ci}-${ii}`;
                const isOpen = openItems.has(key);
                return (
                  <div key={key} className={`faq-item${isOpen ? ' open' : ''}`}>
                    <button
                      type="button"
                      className="faq-question"
                      onClick={() => toggle(key)}
                      aria-expanded={isOpen}
                    >
                      <span className="faq-question-text">{item.q}</span>
                      <span className="faq-icon" aria-hidden="true">{isOpen ? '−' : '+'}</span>
                    </button>
                    <div className="faq-answer-inner">
                      <p className="faq-answer">{item.a}</p>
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
