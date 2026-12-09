import { useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Clock3, Leaf, ShieldCheck } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo'
import { useAuth } from '../hooks/useAuth'

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register'
  const navigate = useNavigate()
  const location = useLocation()
  const { login, register } = useAuth()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const update = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
    setError('')
  }

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    if (isRegister && form.password !== form.confirmPassword) {
      setError('Your passwords do not match.')
      return
    }
    setSubmitting(true)
    try {
      if (isRegister) {
        await register({ name: form.name, email: form.email, phone: form.phone, password: form.password })
      } else {
        await login({ email: form.email, password: form.password })
      }
      const destination = location.state?.from?.pathname || '/profile'
      navigate(destination, { replace: true })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <Link to="/" className="auth-back"><ArrowLeft size={16} /> Back to Dashora</Link>
        <div className="auth-story-content">
          <div className="auth-story-mark"><span>🥬</span><span>🥛</span><span>🍊</span></div>
          <p className="auth-kicker"><Leaf size={15} /> YOUR EVERYDAY, MADE EASIER</p>
          <h1>Good things<br />are on their way.</h1>
          <p className="auth-story-copy">Sign in to make your next Dashora run even quicker. Fresh picks, right when you need them.</p>
          <div className="auth-perks">
            <span><Check size={16} /> Your details, ready at checkout</span>
            <span><Clock3 size={16} /> Everyday essentials in 10 minutes</span>
            <span><ShieldCheck size={16} /> Your account stays yours</span>
          </div>
        </div>
        <span className="auth-story-footer">Freshness meets speed.</span>
      </section>

      <section className="auth-panel">
        <Link to="/" className="auth-mobile-logo"><Logo /></Link>
        <div className="auth-card">
          <div className="auth-card-heading">
            <small>{isRegister ? 'JOIN THE NEIGHBOURHOOD' : 'WELCOME BACK'}</small>
            <h2>{isRegister ? 'Create your account' : 'Sign in to Dashora'}</h2>
            <p>{isRegister ? 'A smoother, speedier shop starts here.' : 'Your favourites and details are right where you left them.'}</p>
          </div>

          <form onSubmit={submit} className="auth-form" noValidate>
            {isRegister && (
              <>
                <label>Full name<input name="name" autoComplete="name" value={form.name} onChange={update} placeholder="e.g. Aanya Mehta" required minLength="2" maxLength="80" /></label>
                <label>Mobile number<div className="auth-phone"><b>+91</b><input name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" value={form.phone} onChange={update} placeholder="98765 43210" maxLength="10" required /></div></label>
              </>
            )}
            <label>Email address<input name="email" type="email" autoComplete="email" value={form.email} onChange={update} placeholder="you@example.com" required /></label>
            <label>Password<input name="password" type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} value={form.password} onChange={update} placeholder={isRegister ? 'At least 10 characters' : 'Enter your password'} minLength={isRegister ? 10 : undefined} maxLength="72" required /></label>
            {isRegister && <label>Confirm password<input name="confirmPassword" type="password" autoComplete="new-password" value={form.confirmPassword} onChange={update} placeholder="Type your password again" required /></label>}
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button type="submit" className="auth-submit" disabled={submitting}>
              {submitting ? 'One moment...' : isRegister ? 'Create account' : 'Sign in'}
              {!submitting && <ArrowRight size={18} />}
            </button>
          </form>

          <p className="auth-switch">
            {isRegister ? 'Already have an account?' : 'New to Dashora?'}
            {' '}<Link to={isRegister ? '/login' : '/register'} state={location.state}>{isRegister ? 'Sign in' : 'Create an account'}</Link>
          </p>
          <p className="auth-privacy">Passwords are securely hashed. Your sign-in session is stored in a protected, HTTP-only cookie.</p>
        </div>
      </section>
    </main>
  )
}
