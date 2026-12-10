import FaqPage from './FaqPage';

const COPY = {
  en: {
    title: 'FAQ — Laying Hens',
    subtitle: "Browse through the questions below — if you don't find what you're looking for,",
    contactLabel: 'contact us.',
    categories: [
      {
        title: 'Location & Pickups',
        items: [
          {
            q: 'Where do I pick up my hens?',
            a: 'We have two pickup locations:\n\n84 Route 148, Bristol, QC\n\n311 Back Bush, Hemmingford, QC, J0L 1H0'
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
            q: 'How do deposits work for laying hens?',
            a: '1 to 12 hens: Paid in full at checkout.\n\n13 to 50 hens: You can choose to pay a 25% deposit to reserve your flock, or pay in full up front.\n\n51+ hens: A 25% deposit is strictly required at checkout.'
          }
        ]
      },
      {
        title: 'The Hens',
        items: [
          {
            q: 'What breeds do you carry?',
            a: 'We carry Brown Lohmann and White Lohmann hens.'
          },
          {
            q: 'How old are the hens at pickup?',
            a: 'The hens are at point-of-lay age, around 18 to 20 weeks old—right when they begin producing eggs.'
          },
          {
            q: 'Are the hens vaccinated?',
            a: 'Please contact us to confirm this information before ordering.'
          },
          {
            q: 'What should I bring for pickup?',
            a: 'Bring a solid, ventilated box or crate. We do not provide boxes.'
          }
        ]
      }
    ]
  },
  fr: {
    title: 'FAQ — Poules pondeuses',
    subtitle: "Vous ne trouvez pas ce que vous cherchez?",
    contactLabel: 'Contactez-nous.',
    categories: [
      {
        title: 'Emplacement et ramassages',
        items: [
          {
            q: 'Où dois-je ramasser mes poules?',
            a: 'Nous avons deux lieux de ramassage :\n\n84, route 148, Bristol (QC)\n\n311 Back Bush, Hemmingford (QC) J0L 1H0'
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
            q: 'Comment fonctionnent les acomptes pour les poules pondeuses?',
            a: "1 à 12 poules : Le paiement complet est requis lors de la commande.\n\n13 à 50 poules : Vous avez le choix de verser un acompte de 25 % pour réserver votre troupeau, ou de payer la totalité à l'avance.\n\n51 poules et plus : Un acompte de 25 % est obligatoire lors de la commande."
          }
        ]
      },
      {
        title: 'Les poules pondeuses',
        items: [
          {
            q: 'Quelles races offrez-vous?',
            a: 'Nous offrons des poules Lohmann Brunes et Lohmann Blanches.'
          },
          {
            q: 'Quel âge ont les poules au moment du ramassage?',
            a: "Les poules sont à l'âge de la ponte, soit environ 18 à 20 semaines, juste au moment où elles commencent à produire des œufs."
          },
          {
            q: 'Les poules sont-elles vaccinées?',
            a: 'Veuillez nous contacter pour confirmer ces renseignements avant de commander.'
          },
          {
            q: 'Quoi apporter lors du ramassage?',
            a: 'Apportez une boîte ou une cage solide et ventilée. Nous ne fournissons pas de boîtes.'
          }
        ]
      }
    ]
  }
};

export default function LayingHensFaq({ lang }) {
  const copy = lang === 'en' ? COPY.en : COPY.fr;
  return (
    <FaqPage
      lang={lang}
      title={copy.title}
      subtitle={copy.subtitle}
      contactLabel={copy.contactLabel}
      categories={copy.categories}
    />
  );
}
