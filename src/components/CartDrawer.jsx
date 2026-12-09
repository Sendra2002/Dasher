import { ArrowRight, ShoppingBag, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useCart } from '../hooks/useCart'
import { calculateCart } from '../utils/cartUtils'
import { formatCurrency } from '../utils/formatCurrency'
import CartItem from './CartItem'

export default function CartDrawer() {
  const navigate = useNavigate()
  const { cart, isCartOpen, setIsCartOpen } = useCart()
  const totals = calculateCart(cart)

  const goToCheckout = () => {
    setIsCartOpen(false)
    navigate('/checkout')
  }

  return (
    <>
      <button className={`drawer-backdrop ${isCartOpen ? 'drawer-backdrop--open' : ''}`} type="button" onClick={() => setIsCartOpen(false)} aria-label="Close cart"></button>
      <aside className={`cart-drawer ${isCartOpen ? 'cart-drawer--open' : ''}`} aria-hidden={!isCartOpen}>
        <div className="drawer-header">
          <div><small>Your basket</small><h2>{totals.itemCount} {totals.itemCount === 1 ? 'item' : 'items'}</h2></div>
          <button type="button" onClick={() => setIsCartOpen(false)} aria-label="Close cart"><X size={21} /></button>
        </div>
        {cart.length ? (
          <>
            <div className="cart-items">
              {cart.map((item) => <CartItem key={item.id} item={item} />)}
            </div>
            <div className="cart-summary">
              <div className="savings-note">You are 10 minutes away from a happy doorstep.</div>
              <div><span>Subtotal</span><strong>{formatCurrency(totals.subtotal)}</strong></div>
              <div><span>Delivery charge</span><strong>{formatCurrency(totals.delivery)}</strong></div>
              <div className="cart-total"><span>To pay</span><strong>{formatCurrency(totals.total)}</strong></div>
              <button className="checkout-button" type="button" onClick={goToCheckout}>
                <span>Proceed to checkout</span><strong>{formatCurrency(totals.total)} <ArrowRight size={18} /></strong>
              </button>
            </div>
          </>
        ) : (
          <div className="empty-cart">
            <span><ShoppingBag size={34} /></span>
            <h3>Your basket is feeling light</h3>
            <p>Add fresh picks and daily essentials to get started.</p>
            <button className="primary-button" type="button" onClick={() => setIsCartOpen(false)}>Start shopping</button>
          </div>
        )}
      </aside>
    </>
  )
}
