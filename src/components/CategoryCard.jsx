import { motion } from 'framer-motion'

export default function CategoryCard({ category, active, onClick }) {
  return (
    <motion.button
      className={`category-card ${active ? 'category-card--active' : ''}`}
      type="button"
      onClick={onClick}
      whileHover={{ y: -5 }}
      whileTap={{ scale: 0.97 }}
    >
      <span className="category-image" style={{ background: category.color }}>
        <span>{category.emoji}</span>
      </span>
      <strong>{category.name}</strong>
    </motion.button>
  )
}
