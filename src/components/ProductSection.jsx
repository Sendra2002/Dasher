import { SearchX } from 'lucide-react'
import ProductCard from './ProductCard'

export default function ProductSection({ products, activeCategory, search, onClear, loading, error, onRetry }) {
  const title = search ? `Results for "${search}"` : activeCategory ? 'Popular near you' : 'Popular Near You'

  return (
    <section className="product-section" id="products">
      <div className="section-heading">
        <div><small>{search || activeCategory ? 'CURATED FOR YOU' : 'BESTSELLERS THIS WEEK'}</small><h2>{title}</h2></div>
        {(search || activeCategory) && <button className="text-button" type="button" onClick={onClear}>Clear filters</button>}
      </div>
      {loading ? (
        <div className="product-grid product-grid--loading" aria-label="Loading products">
          {Array.from({ length: 6 }, (_, index) => <div className="product-skeleton" key={index}></div>)}
        </div>
      ) : error ? (
        <div className="empty-search">
          <h3>We couldn’t load the shelves</h3>
          <p>{error}</p>
          <button className="primary-button" type="button" onClick={onRetry}>Try again</button>
        </div>
      ) : products.length ? (
        <div className="product-grid">
          {products.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      ) : (
        <div className="empty-search">
          <span><SearchX size={28} /></span>
          <h3>No matches on the shelves</h3>
          <p>Try another product name or category.</p>
          <button className="primary-button" type="button" onClick={onClear}>Browse all products</button>
        </div>
      )}
    </section>
  )
}
