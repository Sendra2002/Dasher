import { ChevronDown, MapPin, Search, ShoppingBag, UserRound, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCart } from '../hooks/useCart'
import { useAuth } from '../hooks/useAuth'
import { calculateCart } from '../utils/cartUtils'
import Logo from './Logo'

export default function Header({ search, setSearch }) {
  const { cart, setIsCartOpen } = useCart()
  const { user } = useAuth()
  const { itemCount } = calculateCart(cart)

  return (
    <header className="header">
      <div className="header-inner">
        <Link className="logo-link" to="/"><Logo /></Link>
        <button className="location" type="button" aria-label="Change delivery location">
          <span className="location-icon"><MapPin size={16} /></span>
          <span><small>Deliver to</small><strong>Koramangala <ChevronDown size={14} /></strong></span>
        </button>
        <div className="header-search">
          <Search size={19} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search for atta, milk, snacks..."
            aria-label="Search products"
          />
          {search && <button type="button" onClick={() => setSearch('')} aria-label="Clear search"><X size={17} /></button>}
        </div>
        <div className="header-actions">
          <div className="delivery-time"><span>10</span><small>min</small></div>
          <button className="icon-button cart-button" type="button" onClick={() => setIsCartOpen(true)} aria-label={`Open cart with ${itemCount} items`}>
            <ShoppingBag size={21} />
            {itemCount > 0 && <b key={itemCount} className="cart-count">{itemCount}</b>}
          </button>
          <Link className={`account-link ${user ? 'account-link--signed-in' : ''}`} to={user ? '/profile' : '/login'} aria-label={user ? `Open ${user.name}'s profile` : 'Sign in or create an account'}>
            <span className="account-avatar">{user ? user.name.slice(0, 1).toUpperCase() : <UserRound size={19} />}</span>
            <span className="account-label">{user ? user.name.split(' ')[0] : 'Sign in'}</span>
          </Link>
        </div>
      </div>
    </header>
  )
}
