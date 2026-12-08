import { Link } from 'react-router-dom';
import '../styles/pages/Products.css';

const COPY = {
  en: {
    title: 'Products',
    intro: 'Explore what the farm offers beyond live animals.',
    categories: [
      {
        id: 'fresh-meat',
        title: 'Fresh Meat',
        description: 'We are preparing a fresh-meat section. Product details, availability, and prices will be added when they are confirmed.'
      },
      {
        id: 'merch',
        title: 'Merch',
        description: 'Chicken-inspired shirts, caps, and other farm merchandise are being planned. Item details and ordering information will be added here.'
      }
    ],
    status: 'Coming soon',
    contact: 'Ask us about upcoming products'
  },
  fr: {
    title: 'Produits',
    intro: 'Découvrez les produits de la ferme au-delà des animaux vivants.',
    categories: [
      {
        id: 'fresh-meat',
        title: 'Viandes fraîches',
        description: 'Nous préparons une section pour les viandes fraîches. Les détails, la disponibilité et les prix seront ajoutés lorsqu’ils seront confirmés.'
      },
      {
        id: 'merch',
        title: 'Articles promotionnels',
        description: 'Des chandails, casquettes et autres articles inspirés des poules sont en préparation. Les détails et les modalités de commande seront ajoutés ici.'
      }
    ],
    status: 'Bientôt',
    contact: 'Renseignez-vous sur les prochains produits'
  }
};

export default function Products({ lang }) {
  const copy = COPY[lang] || COPY.fr;

  return (
    <main className="products-page">
      <header className="products-page-header">
        <h1>{copy.title}</h1>
        <p>{copy.intro}</p>
      </header>
      <div className="products-category-grid">
        {copy.categories.map((category) => (
          <section className="products-category-card" id={category.id} key={category.id}>
            <span className="products-category-status">{copy.status}</span>
            <h2>{category.title}</h2>
            <p>{category.description}</p>
            <Link to="/contact">{copy.contact}</Link>
          </section>
        ))}
      </div>
    </main>
  );
}
