import FaqPage from './FaqPage';

const COPY = {
  en: {
    title: 'FAQ — Lambs',
    subtitle: "Browse through the questions below — if you don't find what you're looking for,",
    contactLabel: 'contact us.',
    categories: [
      {
        title: 'Location & Pickups',
        items: [
          {
            q: 'Where do I pick up my lamb?',
            a: 'We have two pickup locations:\n\n84 Route 148, Bristol, QC\n\n315 Back Bush, Hemmingford, QC, J0L 1H0'
          },
          {
            q: 'What are your hours? Do I need an appointment?',
            a: 'We do not have set retail hours. All purchases require a reservation. Once your order is ready, we will email you with your scheduled pickup time. No walk-ins, please!'
          }
        ]
      },
      {
        title: 'Payments & Deposits',
        items: [
          {
            q: 'How do deposits work for lambs?',
            a: "A $100.00 deposit is required per lamb today to secure your reservation. Because the final price is determined by the lamb's weight, your remaining balance will be calculated when you pick them up."
          }
        ]
      },
      {
        title: 'The Lambs',
        items: [
          {
            q: 'What breeds are available and how old are they?',
            a: 'Please contact us to confirm this information before ordering.'
          }
        ]
      }
    ]
  },
  fr: {
    title: 'FAQ — Agneaux',
    subtitle: "Vous ne trouvez pas ce que vous cherchez?",
    contactLabel: 'Contactez-nous.',
    categories: [
      {
        title: 'Emplacement et ramassages',
        items: [
          {
            q: 'Où dois-je ramasser mon agneau?',
            a: 'Nous avons deux lieux de ramassage :\n\n84, route 148, Bristol (QC)\n\n315 Back Bush, Hemmingford (QC) J0L 1H0'
          },
          {
            q: "Quelles sont vos heures d'ouverture? Dois-je prendre rendez-vous?",
            a: "Nous n'avons pas d'heures d'ouverture fixes. Tous les achats nécessitent une réservation. Lorsque votre commande sera prête, nous vous enverrons un courriel avec l'heure de votre rendez-vous. Aucune vente sans rendez-vous!"
          }
        ]
      },
      {
        title: 'Paiements et acomptes',
        items: [
          {
            q: 'Comment fonctionnent les acomptes pour les agneaux?',
            a: "Un acompte de 100,00 $ par agneau est requis aujourd'hui pour confirmer votre réservation. Le prix final étant déterminé par le poids de l'animal, votre solde restant sera calculé lors du ramassage."
          }
        ]
      },
      {
        title: 'Les agneaux',
        items: [
          {
            q: 'Quelles races sont disponibles et quel âge ont-ils?',
            a: 'Veuillez nous contacter pour confirmer ces renseignements avant de commander.'
          }
        ]
      }
    ]
  }
};

export default function LambsFaq({ lang }) {
  const copy = lang === 'en' ? COPY.en : COPY.fr;
  return (
    <FaqPage
      title={copy.title}
      subtitle={copy.subtitle}
      contactLabel={copy.contactLabel}
      categories={copy.categories}
    />
  );
}
