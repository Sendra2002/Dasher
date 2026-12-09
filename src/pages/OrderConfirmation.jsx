import { Check, Clock3, MapPin } from 'lucide-react'
import { motion } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { useCart } from '../hooks/useCart'
import { formatCurrency } from '../utils/formatCurrency'

export default function OrderConfirmation() {
  const [order, setOrder] = useState(null)
  const { clearCart } = useCart()
  const navigate = useNavigate()

  useEffect(() => {
    const saved = sessionStorage.getItem('dashora-last-order')
    if (!saved) {
      navigate('/')
      return
    }
    setOrder(JSON.parse(saved))
    clearCart()
  }, [clearCart, navigate])

  if (!order) return null

  return (
    <main className="confirmation-page">
      <motion.div className="confirmation-card" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}>
        <motion.div className="success-mark" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 0.15 }}><Check size={34} /></motion.div>
        <small>ORDER CONFIRMED</small>
        <h1>It’s on its way, {order.customer.split(' ')[0]}.</h1>
        <p>Your demo order <strong>#{order.id}</strong> has been placed successfully.</p>
        <div className="confirmation-details">
          <div><Clock3 size={20} /><span><small>Estimated arrival</small><strong>10 minutes</strong></span></div>
          <div><MapPin size={20} /><span><small>Delivering to</small><strong>{order.address}</strong></span></div>
        </div>
        <div className="confirmed-items">
          <h2>Purchased products</h2>
          {order.items.map((item) => (
            <div className="confirmed-item" key={item.id}>
              <img src={item.image} alt="" onError={(event) => { event.currentTarget.style.display = 'none' }} />
              <span><strong>{item.name}</strong><small>{item.quantity} item{item.quantity > 1 ? 's' : ''}</small></span>
              <b>{formatCurrency(item.price * item.quantity)}</b>
            </div>
          ))}
          <div className="confirmed-total"><span>Total paid in demo</span><strong>{formatCurrency(order.total)}</strong></div>
        </div>
        <div className="demo-disclaimer">This is a demonstration. No real payment or delivery was initiated.</div>
        <Link className="primary-button" to="/">Continue shopping</Link>
      </motion.div>
    </main>
  )
}
