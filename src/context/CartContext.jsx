import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from 'react'

const CartContext = createContext(null)

function cartReducer(state, action) {
  switch (action.type) {
    case 'ADD':
      return state.some((item) => item.id === action.product.id)
        ? state.map((item) => item.id === action.product.id ? { ...item, quantity: item.quantity + 1 } : item)
        : [...state, { ...action.product, quantity: 1 }]
    case 'INCREASE':
      return state.map((item) => item.id === action.id ? { ...item, quantity: item.quantity + 1 } : item)
    case 'DECREASE':
      return state
        .map((item) => item.id === action.id ? { ...item, quantity: item.quantity - 1 } : item)
        .filter((item) => item.quantity > 0)
    case 'REMOVE':
      return state.filter((item) => item.id !== action.id)
    case 'CLEAR':
      return []
    default:
      return state
  }
}

export function CartProvider({ children }) {
  const [cart, dispatch] = useReducer(cartReducer, [], () => {
    try {
      return JSON.parse(localStorage.getItem('dashora-cart')) || []
    } catch {
      return []
    }
  })
  const [isCartOpen, setIsCartOpen] = useState(false)

  useEffect(() => {
    localStorage.setItem('dashora-cart', JSON.stringify(cart))
  }, [cart])

  const addItem = useCallback((product) => dispatch({ type: 'ADD', product }), [])
  const increaseItem = useCallback((id) => dispatch({ type: 'INCREASE', id }), [])
  const decreaseItem = useCallback((id) => dispatch({ type: 'DECREASE', id }), [])
  const removeItem = useCallback((id) => dispatch({ type: 'REMOVE', id }), [])
  const clearCart = useCallback(() => dispatch({ type: 'CLEAR' }), [])

  const value = useMemo(() => ({
    cart,
    isCartOpen,
    setIsCartOpen,
    addItem,
    increaseItem,
    decreaseItem,
    removeItem,
    clearCart,
  }), [cart, isCartOpen, addItem, increaseItem, decreaseItem, removeItem, clearCart])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  return useContext(CartContext)
}
