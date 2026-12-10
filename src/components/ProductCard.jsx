import { Minus, Plus } from 'lucide-react'
import { motion } from 'framer-motion'
import { useCart } from '../hooks/useCart'
import { formatCurrency } from '../utils/formatCurrency'

export default function ProductCard({ product }) {
  const { cart, addItem, increaseItem, decreaseItem } = useCart()
  const cartItem = cart.find((item) => item.id === product.id)

  return (
    <motion.article className="product-card" whileHover={{ y: -6 }} transition={{ duration: 0.2 }}>
      <div className="product-image-wrap">
        {product.discount && <span className="discount-badge">{product.discount}% OFF</span>}
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.src = `https://placehold.co/700x700/F7F5EF/17152B?text=${encodeURIComponent(product.name)}`
          }}
        />
      </div>
      <div className="product-info">
        <small>{product.quantity}</small>
        <h3>{product.name}</h3>
        <div className="product-bottom">
          <div className="price">
            <strong>{formatCurrency(product.price)}</strong>
            {product.originalPrice && <del>{formatCurrency(product.originalPrice)}</del>}
          </div>
          {!cartItem ? (
            <button className="add-button" type="button" onClick={() => addItem(product)} disabled={product.stock === 0}>
              {product.stock === 0 ? 'SOLD OUT' : <>ADD <Plus size={14} /></>}
            </button>
          ) : (
            <div className="quantity-control" aria-label={`Quantity for ${product.name}`}>
              <button type="button" onClick={() => decreaseItem(product.id)} aria-label="Decrease quantity"><Minus size={13} /></button>
              <strong>{cartItem.quantity}</strong>
              <button type="button" onClick={() => increaseItem(product.id)} aria-label="Increase quantity"><Plus size={13} /></button>
            </div>
          )}
        </div>
      </div>
    </motion.article>
  )
}
