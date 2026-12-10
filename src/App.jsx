import { useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Header from './components/Header'
import Footer from './components/Footer'
import CartDrawer from './components/CartDrawer'
import Home from './pages/Home'
import Checkout from './pages/Checkout'
import OrderConfirmation from './pages/OrderConfirmation'
import AuthPage from './pages/AuthPage'
import ProfilePage from './pages/ProfilePage'
import AdminDashboard from './pages/AdminDashboard'
import { useAuth } from './hooks/useAuth'

function RequireAuth({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <main className="auth-loading"><span className="loading-spinner"></span><p>Checking your account...</p></main>
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  return children
}

function RequireAdmin({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <main className="auth-loading"><span className="loading-spinner"></span><p>Checking your account...</p></main>
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  if (user.role !== 'admin') return <Navigate to="/profile" replace />
  return children
}

function AppShell() {
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('')
  const location = useLocation()
  const isHome = location.pathname === '/'
  const { user } = useAuth()

  return (
    <>
      {isHome && <Header search={search} setSearch={setSearch} />}
      <Routes>
        <Route path="/" element={
          <Home
            search={search}
            setSearch={setSearch}
            activeCategory={activeCategory}
            setActiveCategory={setActiveCategory}
          />
        } />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/order-confirmation" element={<OrderConfirmation />} />
        <Route path="/login" element={user ? <Navigate to="/profile" replace /> : <AuthPage mode="login" />} />
        <Route path="/register" element={user ? <Navigate to="/profile" replace /> : <AuthPage mode="register" />} />
        <Route path="/profile" element={<RequireAuth><ProfilePage /></RequireAuth>} />
        <Route path="/admin" element={<RequireAdmin><AdminDashboard /></RequireAdmin>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {isHome && <Footer />}
      <CartDrawer />
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  )
}
