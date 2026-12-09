import { Minus, Plus, Trash2 } from 'lucide-react'
import { useCart } from '../hooks/useCart'
import { formatCurrency } from '../utils/formatCurrency'

export default function CartItem({ item }) {
  const { increaseItem, decreaseItem, removeItem } = useCart()
  return (
    <div className="cart-item">
      <img
        src={item.image}
        alt={item.name}
        onError={(event) => { event.currentTarget.src = `https://placehold.co/180x180/F7F5EF/17152B?text=${encodeURIComponent(item.name)}` }}
      />
      <div className="cart-item-info">
        <small>{item.quantity} in basket</small>
        <h4>{item.name}</h4>
        <strong>{formatCurrency(item.price)}</strong>
      </div>
      <div className="cart-item-actions">
        <div className="quantity-control">
          <button type="button" onClick={() => decreaseItem(item.id)} aria-label="Decrease quantity"><Minus size={13} /></button>
          <strong>{item.quantity}</strong>
          <button type="button" onClick={() => increaseItem(item.id)} aria-label="Increase quantity"><Plus size={13} /></button>
        </div>
        <button className="remove-button" type="button" onClick={() => removeItem(item.id)} aria-label={`Remove ${item.name}`}><Trash2 size={14} /></button>
      </div>
    </div>
  )
}
