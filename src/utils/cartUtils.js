export const DELIVERY_CHARGE = 25

export function calculateCart(items) {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  return {
    itemCount,
    subtotal,
    delivery: items.length ? DELIVERY_CHARGE : 0,
    total: subtotal + (items.length ? DELIVERY_CHARGE : 0),
  }
}
