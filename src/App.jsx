import { useState } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import Header from './components/Header'
import Footer from './components/Footer'
import CartDrawer from './components/CartDrawer'
import Home from './pages/Home'
import Checkout from './pages/Checkout'
import OrderConfirmation from './pages/OrderConfirmation'

function AppShell() {
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('')
  const location = useLocation()
  const isHome = location.pathname === '/'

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
