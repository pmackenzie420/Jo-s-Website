import FaqPage from './FaqPage';

const COPY = {
  en: {
    title: "FAQ — Day-Old Chicks",
    subtitle: "Browse through the questions below — if you don't find what you're looking for,",
    contactLabel: 'contact us.',
    categories: [
      {
        title: 'Location & Pickups',
        items: [
          {
            q: 'Where do I pick up my chicks?',
            a: 'We have two pickup locations:\n\n84 Route 148, Bristol, QC\n\n311 Back Bush, Hemmingford, QC, J0L 1H0'
          },
          {
            q: 'What are your hours? Do I need an appointment?',
            a: 'We do not have set retail hours. All purchases require a reservation. Once your order is ready, we will email you with your scheduled pickup time. No walk-ins, please!'
          }
        ]
      },
      {
        title: 'Payments',
        items: [
          {
            q: 'How do payments work for meat chicks?',
            a: 'Meat chicks must be paid in full up front when ordering. There is no deposit option for meat chicks.'
          }
        ]
      },
      {
        title: 'The Chicks',
        items: [
          {
            q: 'What breed of chicks do you sell?',
            a: 'We sell White Ross meat chicks.'
          },
          {
            q: 'Are the chicks sexed?',
            a: 'No, our chicks are sold "straight run" (unsexed).'
          },
          {
            q: 'What is the minimum order quantity?',
            a: 'There is a minimum order of 25 chicks.'
          },
          {
            q: 'Are the chicks vaccinated?',
            a: 'Please contact us to confirm this information before ordering.'
          },
          {
            q: 'What do I need to have ready before pickup?',
            a: 'You will need a brooder set up with a heat source, bedding, water, and chick starter feed before bringing them home. For transport, bring a cardboard box with ventilation holes and keep your vehicle warm on the way home.'
          }
        ]
      }
    ]
  },
  fr: {
    title: "FAQ — Poussins d'un jour",
    subtitle: "Vous ne trouvez pas ce que vous cherchez?",
    contactLabel: 'Contactez-nous.',
    categories: [
      {
        title: 'Emplacement et ramassages',
        items: [
          {
            q: 'Où dois-je ramasser mes poussins?',
            a: 'Nous avons deux lieux de ramassage :\n\n84, route 148, Bristol (QC)\n\n311 Back Bush, Hemmingford (QC) J0L 1H0'
          },
          {
            q: "Quelles sont vos heures d'ouverture? Dois-je prendre rendez-vous?",
            a: "Nous n'avons pas d'heures d'ouverture fixes. Tous les achats nécessitent une réservation. Lorsque votre commande sera prête, nous vous enverrons un courriel avec l'heure de votre rendez-vous. Aucune vente sans rendez-vous!"
          }
        ]
      },
      {
        title: 'Paiements',
        items: [
          {
            q: 'Comment fonctionnent les paiements pour les poussins?',
            a: "Les poussins à chair doivent être payés en totalité lors de la commande. Il n'y a pas d'option d'acompte pour les poussins."
          }
        ]
      },
      {
        title: 'Les poussins',
        items: [
          {
            q: 'Quelle race de poussins vendez-vous?',
            a: 'Nous vendons des poussins à chair Ross Blanc.'
          },
          {
            q: 'Les poussins sont-ils sexés?',
            a: 'Non, nos poussins sont vendus non sexés (mâles et femelles mélangés).'
          },
          {
            q: 'Quelle est la quantité minimale à commander?',
            a: 'La commande minimale est de 25 poussins.'
          },
          {
            q: 'Les poussins sont-ils vaccinés?',
            a: 'Veuillez nous contacter pour confirmer ces renseignements avant de commander.'
          },
          {
            q: "Qu'est-ce que je dois préparer avant le ramassage?",
            a: "Vous aurez besoin d'une éleveuse prête avec une source de chaleur, de la litière, de l'eau et de la moulée de démarrage avant de les rapporter à la maison. Pour le transport, apportez une boîte en carton avec des trous de ventilation et gardez-les au chaud pendant le trajet."
          }
        ]
      }
    ]
  }
};

export default function DayOldChicksFaq({ lang }) {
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
