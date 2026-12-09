import { categories } from '../data/categories'
import CategoryCard from './CategoryCard'

export default function CategorySection({ activeCategory, setActiveCategory }) {
  return (
    <section className="category-section" id="categories">
      <div className="section-heading">
        <div><small>EXPLORE THE AISLES</small><h2>What are you looking for?</h2></div>
        {activeCategory && <button type="button" className="text-button" onClick={() => setActiveCategory('')}>View all</button>}
      </div>
      <div className="category-grid">
        {categories.map((category) => (
          <CategoryCard
            key={category.id}
            category={category}
            active={activeCategory === category.id}
            onClick={() => setActiveCategory(activeCategory === category.id ? '' : category.id)}
          />
        ))}
      </div>
    </section>
  )
}
