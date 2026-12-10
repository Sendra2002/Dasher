import { useState } from 'react'
import { ArrowLeft, BadgeCheck, CalendarDays, LogOut, Mail, Phone, Save, UserRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo'
import { useAuth } from '../hooks/useAuth'

function formatMemberDate(value) {
  return new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(new Date(value))
}

export default function ProfilePage() {
  const navigate = useNavigate()
  const { user, updateProfile, logout } = useAuth()
  const [form, setForm] = useState({ name: user.name, phone: user.phone })
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setNotice('')
    setSaving(true)
    try {
      const updatedUser = await updateProfile(form)
      setForm({ name: updatedUser.name, phone: updatedUser.phone })
      setNotice('Your profile has been updated.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  const signOut = async () => {
    setError('')
    setSigningOut(true)
    try {
      await logout()
      navigate('/', { replace: true })
    } catch (requestError) {
      setError(requestError.message)
      setSigningOut(false)
    }
  }

  return (
    <main className="profile-page">
      <div className="profile-topbar"><Link to="/"><Logo /></Link><Link className="back-link" to="/"><ArrowLeft size={16} /> Back to shopping</Link></div>
      <div className="profile-shell">
        <div className="profile-heading"><small>YOUR DASHORA</small><h1>Your account, your way.</h1><p>Manage your personal details for a quicker checkout.</p></div>
        <div className="profile-layout">
          <aside className="profile-card">
            <div className="profile-avatar">{user.name.slice(0, 1).toUpperCase()}</div>
            <h2>{user.name}</h2><p>{user.email}</p>
            <span className="member-since"><CalendarDays size={15} /> Member since {formatMemberDate(user.createdAt)}</span>
            <div className="profile-badge"><BadgeCheck size={17} /> {user.role === 'admin' ? 'Dashora administrator' : 'Dashora customer'}</div>
            {user.role === 'admin' && <Link className="admin-profile-link" to="/admin">Open admin dashboard</Link>}
            <button type="button" className="signout-button" onClick={signOut} disabled={signingOut}><LogOut size={17} /> {signingOut ? 'Signing out...' : 'Sign out'}</button>
          </aside>
          <section className="profile-details">
            <div className="profile-section-title"><div><small>PERSONAL DETAILS</small><h2>Profile information</h2></div><UserRound size={20} /></div>
            <form className="profile-form" onSubmit={submit}>
              <label>Full name<input name="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} minLength="2" maxLength="80" required /></label>
              <label>Email address<div className="profile-readonly"><Mail size={17} /><input value={user.email} readOnly aria-describedby="email-note" /></div><small id="email-note" className="field-note">Email address cannot be changed here.</small></label>
              <label>Mobile number<div className="profile-readonly"><Phone size={17} /><span>+91</span><input name="phone" type="tel" inputMode="numeric" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} maxLength="10" required /></div></label>
              {error && <p className="auth-error" role="alert">{error}</p>}
              {notice && <p className="profile-success" role="status">{notice}</p>}
              <button type="submit" className="auth-submit profile-save" disabled={saving}><Save size={17} /> {saving ? 'Saving changes...' : 'Save changes'}</button>
            </form>
          </section>
        </div>
      </div>
    </main>
  )
}
