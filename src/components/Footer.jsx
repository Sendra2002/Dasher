import { Camera, MessageCircle, Send } from 'lucide-react'
import { Link } from 'react-router-dom'
import Logo from './Logo'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div className="footer-brand"><Logo inverse /><p>Freshness meets speed. Your everyday essentials, delivered in 10 minutes.</p></div>
        <div><h3>Dashora</h3><a href="#categories">Categories</a><a href="#products">Popular picks</a><Link to="/checkout">Checkout</Link></div>
        <div><h3>Help</h3><a href="mailto:hello@dashora.demo">Contact us</a><span>support@dashora.demo</span><span>+91 98765 43210</span></div>
        <div><h3>Follow the freshness</h3><div className="socials"><a href="#instagram" aria-label="Instagram"><Camera size={18} /></a><a href="#chat" aria-label="Community"><MessageCircle size={18} /></a><a href="#updates" aria-label="Updates"><Send size={18} /></a></div></div>
      </div>
      <div className="footer-bottom"><span>© 2026 Dashora. Demo application.</span><span>Made for your everyday rush.</span></div>
    </footer>
  )
}
