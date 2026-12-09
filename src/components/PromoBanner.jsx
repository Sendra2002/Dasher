import { ArrowRight } from 'lucide-react'

export default function PromoBanner({ onShop }) {
  return (
    <section className="promo-banner">
      <div className="promo-copy">
        <small>THIS WEEK'S FRESH DROP</small>
        <h2>Fresh picks.<br />Crazy quick delivery.</h2>
      </div>
      <div className="promo-art" aria-hidden="true">
        <span className="promo-orange">🍊</span>
        <span className="promo-leaf">🥬</span>
        <span className="promo-basket">🧺</span>
      </div>
      <button type="button" onClick={onShop}>Explore freshness <ArrowRight size={18} /></button>
    </section>
  )
}
