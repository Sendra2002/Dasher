import { useMemo } from 'react'
import Hero from '../components/Hero'
import CategorySection from '../components/CategorySection'
import PromoBanner from '../components/PromoBanner'
import ProductSection from '../components/ProductSection'
import { products } from '../data/products'
import { categories } from '../data/categories'

export default function Home({ search, setSearch, activeCategory, setActiveCategory }) {
  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase()
    return products.filter((product) => {
      const categoryName = categories.find((category) => category.id === product.category)?.name || ''
      const matchesSearch = !query || `${product.name} ${product.category} ${categoryName} ${product.quantity}`.toLowerCase().includes(query)
      const matchesCategory = !activeCategory || product.category === activeCategory
      return matchesSearch && matchesCategory
    })
  }, [search, activeCategory])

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
          products={filteredProducts}
          activeCategory={activeCategory}
          search={search}
          onClear={clearFilters}
        />
      </div>
    </main>
  )
}
