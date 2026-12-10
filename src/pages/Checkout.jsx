import { useState } from 'react'
import { ArrowLeft, Clock3, ShieldCheck } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../hooks/useCart'
import { calculateCart } from '../utils/cartUtils'
import { formatCurrency } from '../utils/formatCurrency'
import { useAuth } from '../hooks/useAuth'
import { apiRequest } from '../services/apiClient'

export default function Checkout() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { cart } = useCart()
  const totals = calculateCart(cart)
  const [form, setForm] = useState({ name: user?.name ?? null, mobile: user?.phone ?? null, address: '' })
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value })

  const submit = async (event) => {
    event.preventDefault()
    const nextErrors = {}
    const name = form.name ?? user?.name ?? ''
    const mobile = form.mobile ?? user?.phone ?? ''
    if (name.trim().length < 2) nextErrors.name = 'Enter your full name'
    if (!/^[6-9]\d{9}$/.test(mobile)) nextErrors.mobile = 'Enter a valid 10-digit mobile number'
    if (form.address.trim().length < 8) nextErrors.address = 'Enter a complete delivery address'
    if (!cart.length) nextErrors.cart = 'Your basket is empty'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    setSubmitting(true)
    try {
      const { order } = await apiRequest('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName: name.trim(),
          address: form.address.trim(),
          mobile,
          items: cart.map((item) => ({ productId: item.id, quantity: item.quantity })),
        }),
      })
      sessionStorage.setItem('dashora-last-order', JSON.stringify(order))
      navigate('/order-confirmation')
    } catch (requestError) {
      setErrors((current) => ({ ...current, order: requestError.message }))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="checkout-page">
      <div className="checkout-shell">
        <Link className="back-link" to="/"><ArrowLeft size={17} /> Back to shopping</Link>
        <div className="checkout-heading"><small>SECURE DEMO CHECKOUT</small><h1>Almost at your doorstep.</h1></div>
        <div className="checkout-layout">
          <form className="checkout-form" onSubmit={submit} noValidate>
            <section>
              <div className="form-section-heading"><span>1</span><div><h2>Delivery details</h2><p>Where should your order arrive?</p></div></div>
              <label>Customer name<input name="name" value={form.name ?? user?.name ?? ''} onChange={update} placeholder="Enter full name" /></label>
              {errors.name && <small className="field-error">{errors.name}</small>}
              <label>Mobile number<div className="phone-field"><b>+91</b><input name="mobile" value={form.mobile ?? user?.phone ?? ''} onChange={update} inputMode="numeric" maxLength="10" placeholder="98765 43210" /></div></label>
              {errors.mobile && <small className="field-error">{errors.mobile}</small>}
              <label>Delivery address<textarea name="address" value={form.address} onChange={update} placeholder="House / flat, street, area and landmark" rows="3"></textarea></label>
              {errors.address && <small className="field-error">{errors.address}</small>}
            </section>
            <div className="demo-note"><ShieldCheck size={18} /><span><strong>Demo checkout</strong><br />No payment or real delivery will be initiated.</span></div>
            {errors.cart && <small className="field-error">{errors.cart}</small>}
            {errors.order && <small className="field-error" role="alert">{errors.order}</small>}
            <button className="place-order-button" type="submit" disabled={submitting}>
              {submitting ? 'Placing your order...' : `Place demo order · ${formatCurrency(totals.total)}`}
            </button>
          </form>

          <aside className="order-summary">
            <h2>Order summary</h2>
            {cart.length ? cart.map((item) => (
              <div className="summary-item" key={item.id}>
                <img src={item.image} alt="" onError={(event) => { event.currentTarget.style.display = 'none' }} />
                <div><strong>{item.name}</strong><small>{item.quantity} × {formatCurrency(item.price)}</small></div>
                <b>{formatCurrency(item.price * item.quantity)}</b>
              </div>
            )) : <p className="summary-empty">No items in your basket.</p>}
            <div className="summary-totals">
              <div><span>Subtotal</span><strong>{formatCurrency(totals.subtotal)}</strong></div>
              <div><span>Delivery</span><strong>{formatCurrency(totals.delivery)}</strong></div>
              <div className="summary-total"><span>Total</span><strong>{formatCurrency(totals.total)}</strong></div>
            </div>
            <div className="delivery-estimate"><Clock3 size={18} /><div><small>Estimated delivery</small><strong>In 10 minutes</strong></div></div>
          </aside>
        </div>
      </div>
    </main>
  )
}
