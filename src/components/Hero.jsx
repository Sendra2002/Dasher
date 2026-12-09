import { motion } from 'framer-motion'
import { ArrowRight, Clock3, ShieldCheck } from 'lucide-react'

export default function Hero({ onShop }) {
  return (
    <section className="hero">
      <motion.div className="hero-copy" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65 }}>
        <div className="eyebrow"><span></span> Your neighbourhood, delivered</div>
        <h1>Everything you need.<br /><em>Before you even wait.</em></h1>
        <p>Fresh groceries, daily essentials, and happy cravings at your door in just 10 minutes.</p>
        <button className="primary-button" type="button" onClick={onShop}>Shop now <ArrowRight size={19} /></button>
        <div className="hero-trust">
          <span><ShieldCheck size={17} /> Freshness assured</span>
          <span><Clock3 size={17} /> Live in 10 min</span>
        </div>
      </motion.div>

      <motion.div className="hero-visual" initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.1 }}>
        <div className="hero-glow"></div>
        <motion.div className="basket" animate={{ y: [0, -8, 0], rotate: [-1, 1, -1] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
          <div className="basket-lid"></div>
          <div className="basket-body">
            <span className="fruit fruit-apple">🍎</span>
            <span className="fruit fruit-milk">🥛</span>
            <span className="fruit fruit-bread">🥖</span>
            <span className="fruit fruit-avocado">🥑</span>
            <span className="fruit fruit-oranges">🍊</span>
          </div>
        </motion.div>
        <motion.div className="float-card float-card--top" animate={{ y: [0, -10, 0] }} transition={{ duration: 3.4, repeat: Infinity }}>
          <span>🍓</span><div><strong>Fresh today</strong><small>Picked locally</small></div>
        </motion.div>
        <motion.div className="float-card float-card--bottom" animate={{ y: [0, 9, 0] }} transition={{ duration: 4, repeat: Infinity }}>
          <div className="delivery-icon">⚡</div><div><strong>10 min</strong><small>Superfast delivery</small></div>
        </motion.div>
        <div className="hero-dots"></div>
      </motion.div>
    </section>
  )
}
