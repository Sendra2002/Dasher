import { useState } from 'react'
import Hero from '../components/Hero'
import CategorySection from '../components/CategorySection'
import PromoBanner from '../components/PromoBanner'
import ProductSection from '../components/ProductSection'
import { useProducts } from '../hooks/useProducts'

export default function Home({ search, setSearch, activeCategory, setActiveCategory }) {
  const [reloadKey, setReloadKey] = useState(0)
  const { products, loading, error } = useProducts({ search, category: activeCategory, reloadKey })

  const scrollToProducts = () => document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' })
  const clearFilters = () => {
    setSearch('')
    setActiveCategory('')
  }

  return (
    <main>
      <Hero onShop={scrollToProducts} />
      <div className="page-shell">
        <PromoBanner onShop={scrollToProducts} />
        <CategorySection activeCategory={activeCategory} setActiveCategory={setActiveCategory} />
        <ProductSection
          products={products}
          activeCategory={activeCategory}
          search={search}
          onClear={clearFilters}
          loading={loading}
          error={error}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      </div>
    </main>
  )
}
