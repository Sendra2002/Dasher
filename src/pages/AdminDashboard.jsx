import { useEffect, useState } from 'react'
import { ArrowDownToLine, ArrowLeft, Boxes, ClipboardList, PackagePlus, Pencil, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { categories } from '../data/categories'
import Logo from '../components/Logo'
import { apiRequest } from '../services/apiClient'
import { formatCurrency } from '../utils/formatCurrency'

const statusTransitions = {
  placed: ['confirmed', 'cancelled'],
  confirmed: ['picking', 'cancelled'],
  picking: ['out_for_delivery', 'cancelled'],
  out_for_delivery: ['delivered'],
  delivered: [],
  cancelled: [],
}

const emptyProduct = {
  name: '',
  quantity: '',
  category: 'fruits',
  price: '',
  originalPrice: '',
  discount: '',
  image: '',
  stock: '0',
}

function ProductEditor({ product, onClose, onSave }) {
  const [form, setForm] = useState(product ? {
    name: product.name,
    quantity: product.quantity,
    category: product.category,
    price: String(product.price),
    originalPrice: product.originalPrice ? String(product.originalPrice) : '',
    discount: product.discount ? String(product.discount) : '',
    image: product.image,
    stock: String(product.stock),
  } : emptyProduct)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const update = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
    setError('')
  }

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await onSave({
        ...form,
        price: Number(form.price),
        originalPrice: form.originalPrice ? Number(form.originalPrice) : null,
        discount: form.discount ? Number(form.discount) : null,
        stock: Number(form.stock),
      })
    } catch (requestError) {
      setError(requestError.message)
      setSaving(false)
    }
  }

  return (
    <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="admin-product-form" onSubmit={submit} aria-labelledby="product-editor-title">
        <div className="admin-modal-title">
          <div><small>PRODUCT CATALOGUE</small><h2 id="product-editor-title">{product ? 'Edit product' : 'Add a product'}</h2></div>
          <button type="button" className="admin-close" onClick={onClose} aria-label="Close form">×</button>
        </div>
        <div className="admin-form-grid">
          <label>Product name<input name="name" value={form.name} onChange={update} required minLength="2" maxLength="120" /></label>
          <label>Size / quantity<input name="quantity" value={form.quantity} onChange={update} placeholder="e.g. 500 g" required /></label>
          <label>Category<select name="category" value={form.category} onChange={update}>{categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
          <label>Selling price (₹)<input name="price" type="number" min="1" max="1000000" step="1" value={form.price} onChange={update} required /></label>
          <label>Original price (₹)<input name="originalPrice" type="number" min="1" max="1000000" step="1" value={form.originalPrice} onChange={update} placeholder="Optional" /></label>
          <label>Discount (%)<input name="discount" type="number" min="1" max="100" step="1" value={form.discount} onChange={update} placeholder="Optional" /></label>
          <label>Available stock<input name="stock" type="number" min="0" max="1000000" step="1" value={form.stock} onChange={update} required /></label>
          <label className="admin-form-wide">Image URL<input name="image" type="url" value={form.image} onChange={update} placeholder="https://..." required /></label>
        </div>
        {error && <p className="admin-error" role="alert">{error}</p>}
        <div className="admin-form-actions">
          <button className="admin-secondary-button" type="button" onClick={onClose}>Cancel</button>
          <button className="admin-primary-button" type="submit" disabled={saving}>{saving ? 'Saving...' : product ? 'Save changes' : 'Add product'}</button>
        </div>
      </form>
    </div>
  )
}

export default function AdminDashboard() {
  const [tab, setTab] = useState('catalogue')
  const [dashboard, setDashboard] = useState({
    key: -1,
    products: [],
    inventory: [],
    orders: [],
    error: '',
  })
  const [editorProduct, setEditorProduct] = useState(undefined)
  const [operationError, setOperationError] = useState('')
  const [notice, setNotice] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const { products, inventory, orders } = dashboard
  const loading = dashboard.key !== reloadKey
  const error = operationError || (!loading ? dashboard.error : '')

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      apiRequest('/api/products?limit=100', { signal: controller.signal }),
      apiRequest('/api/inventory', { signal: controller.signal }),
      apiRequest('/api/admin/orders', { signal: controller.signal }),
    ])
      .then(([catalogue, stock, orderList]) => {
        if (!controller.signal.aborted) {
          setDashboard({
            key: reloadKey,
            products: catalogue.products,
            inventory: stock.inventory,
            orders: orderList.orders,
            error: '',
          })
        }
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError' && !controller.signal.aborted) {
          setDashboard({
            key: reloadKey,
            products: [],
            inventory: [],
            orders: [],
            error: requestError.message,
          })
        }
      })
    return () => controller.abort()
  }, [reloadKey])

  const refresh = (message) => {
    setOperationError('')
    setNotice(message)
    setReloadKey((key) => key + 1)
  }

  const saveProduct = async (details) => {
    if (editorProduct) {
      await apiRequest(`/api/products/${editorProduct.id}`, {
        method: 'PATCH',
        body: JSON.stringify(details),
      })
      setEditorProduct(undefined)
      refresh('Product and stock updated.')
      return
    }
    await apiRequest('/api/products', { method: 'POST', body: JSON.stringify(details) })
    setEditorProduct(undefined)
    refresh('Product added to the catalogue.')
  }

  const removeProduct = async (product) => {
    if (!window.confirm(`Remove ${product.name} from the active catalogue?`)) return
    setOperationError('')
    setNotice('')
    try {
      await apiRequest(`/api/products/${product.id}`, { method: 'DELETE' })
      refresh('Product removed from the active catalogue.')
    } catch (requestError) {
      setOperationError(requestError.message)
    }
  }

  const saveStock = async (productId, stock) => {
    setOperationError('')
    setNotice('')
    try {
      await apiRequest(`/api/inventory/${productId}`, {
        method: 'PATCH',
        body: JSON.stringify({ stock: Number(stock) }),
      })
      refresh('Inventory level updated.')
    } catch (requestError) {
      setOperationError(requestError.message)
    }
  }

  const changeOrderStatus = async (orderId, status) => {
    setOperationError('')
    setNotice('')
    try {
      await apiRequest(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      refresh('Order status updated.')
    } catch (requestError) {
      setOperationError(requestError.message)
      setReloadKey((key) => key + 1)
    }
  }

  const lowStock = inventory.filter((item) => item.stock < 6).length
  const tabs = [
    { id: 'catalogue', label: 'Catalogue', icon: ClipboardList },
    { id: 'inventory', label: 'Inventory', icon: Boxes },
    { id: 'orders', label: 'Orders', icon: ArrowDownToLine },
  ]

  return (
    <main className="admin-page">
      <header className="admin-topbar">
        <Link to="/"><Logo /></Link>
        <div className="admin-top-actions"><span><ShieldCheck size={16} /> ADMIN CONSOLE</span><Link to="/profile">My account</Link></div>
      </header>
      <div className="admin-shell">
        <Link className="admin-back-link" to="/"><ArrowLeft size={15} /> Storefront</Link>
        <div className="admin-heading">
          <div><small>DASHORA OPERATIONS</small><h1>Catalogue & orders</h1><p>Keep your shelves accurate and every order moving.</p></div>
          <button type="button" className="admin-refresh" onClick={() => setReloadKey((key) => key + 1)} aria-label="Refresh dashboard"><RefreshCw size={17} /> Refresh</button>
        </div>
        <div className="admin-metrics">
          <article><span>Active products</span><strong>{products.length}</strong><small>In the live catalogue</small></article>
          <article><span>Low stock items</span><strong className={lowStock ? 'metric-warning' : ''}>{lowStock}</strong><small>6 units or fewer</small></article>
          <article><span>Orders to manage</span><strong>{orders.filter((order) => !['delivered', 'cancelled'].includes(order.status)).length}</strong><small>Awaiting completion</small></article>
        </div>

        <nav className="admin-tabs" aria-label="Management sections">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button type="button" key={id} onClick={() => setTab(id)} className={tab === id ? 'admin-tab admin-tab--active' : 'admin-tab'}>
              <Icon size={16} /> {label}{id === 'orders' && <b>{orders.length}</b>}
            </button>
          ))}
          {tab === 'catalogue' && <button className="admin-primary-button admin-add-button" type="button" onClick={() => setEditorProduct(null)}><PackagePlus size={16} /> Add product</button>}
        </nav>

        {error && <div className="admin-error admin-banner" role="alert">{error}</div>}
        {notice && <div className="admin-notice" role="status">{notice}</div>}
        {loading ? <div className="admin-loading"><span className="loading-spinner"></span> Loading operations data...</div> : (
          <>
            {tab === 'catalogue' && (
              <section className="admin-panel">
                <div className="admin-panel-heading"><div><h2>Product catalogue</h2><p>Pricing and listing status for all active products.</p></div><span>{products.length} products</span></div>
                <div className="admin-table-scroll">
                  <table className="admin-table">
                    <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
                    <tbody>{products.map((product) => (
                      <tr key={product.id}>
                        <td><div className="admin-product-cell"><img src={product.image} alt="" onError={(event) => { event.currentTarget.style.display = 'none' }} /><span><strong>{product.name}</strong><small>{product.quantity}</small></span></div></td>
                        <td>{categories.find((category) => category.id === product.category)?.name || product.category}</td>
                        <td><strong>{formatCurrency(product.price)}</strong>{product.originalPrice && <del>{formatCurrency(product.originalPrice)}</del>}</td>
                        <td><span className={product.stock < 6 ? 'stock-pill stock-pill--low' : 'stock-pill'}>{product.stock} units</span></td>
                        <td><div className="admin-row-actions"><button type="button" onClick={() => setEditorProduct(product)} aria-label={`Edit ${product.name}`}><Pencil size={15} /></button><button type="button" className="admin-delete" onClick={() => removeProduct(product)} aria-label={`Remove ${product.name}`}><Trash2 size={15} /></button></div></td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              </section>
            )}

            {tab === 'inventory' && (
              <section className="admin-panel">
                <div className="admin-panel-heading"><div><h2>Inventory levels</h2><p>Adjust available stock. New orders reserve stock immediately.</p></div><span>{inventory.length} tracked items</span></div>
                <div className="admin-table-scroll">
                  <table className="admin-table">
                    <thead><tr><th>Product</th><th>Category</th><th>Available</th><th>Update stock</th></tr></thead>
                    <tbody>{inventory.map((item) => <InventoryRow key={item.id} item={item} onSave={saveStock} />)}</tbody>
                  </table>
                </div>
              </section>
            )}

            {tab === 'orders' && (
              <section className="admin-panel">
                <div className="admin-panel-heading"><div><h2>Order management</h2><p>Progress each order through its valid delivery status.</p></div><span>{orders.length} total</span></div>
                {orders.length ? <div className="admin-orders">
                  {orders.map((order) => <article className="admin-order" key={order.orderId}>
                    <div className="admin-order-top">
                      <div><small>ORDER {order.id}</small><h3>{order.customer}</h3><span>{order.mobile} · {new Date(order.placedAt).toLocaleString('en-IN')}</span></div>
                      <strong>{formatCurrency(order.total)}</strong>
                    </div>
                    <p className="admin-order-address">{order.address}</p>
                    <div className="admin-order-items">{order.items.map((item) => <span key={item.id}>{item.name} × {item.quantity}</span>)}</div>
                    <div className="admin-order-bottom"><span className={`order-status order-status--${order.status}`}>{order.status.replaceAll('_', ' ')}</span>
                      <label>Update status<select value={order.status} disabled={!statusTransitions[order.status].length} onChange={(event) => changeOrderStatus(order.orderId, event.target.value)}>
                        <option value={order.status}>{order.status.replaceAll('_', ' ')}</option>
                        {statusTransitions[order.status].map((status) => <option value={status} key={status}>{status.replaceAll('_', ' ')}</option>)}
                      </select></label>
                    </div>
                  </article>)}
                </div> : <div className="admin-empty"><ClipboardList size={28} /><h3>No orders yet</h3><p>Placed orders will appear here with their delivery details.</p></div>}
              </section>
            )}
          </>
        )}
      </div>
      {editorProduct !== undefined && <ProductEditor product={editorProduct} onClose={() => setEditorProduct(undefined)} onSave={saveProduct} />}
    </main>
  )
}

function InventoryRow({ item, onSave }) {
  const [stock, setStock] = useState(String(item.stock))
  const [saving, setSaving] = useState(false)
  const submit = async () => {
    setSaving(true)
    await onSave(item.id, stock)
    setSaving(false)
  }
  return (
    <tr>
      <td><span><strong>{item.name}</strong><small className="admin-unit">{item.quantity}</small></span></td>
      <td>{categories.find((category) => category.id === item.category)?.name || item.category}</td>
      <td><span className={item.stock < 6 ? 'stock-pill stock-pill--low' : 'stock-pill'}>{item.stock} units</span></td>
      <td><div className="inventory-edit"><input type="number" min="0" max="1000000" step="1" value={stock} onChange={(event) => setStock(event.target.value)} aria-label={`Available stock for ${item.name}`} /><button type="button" onClick={submit} disabled={saving || stock === String(item.stock)}>{saving ? 'Saving' : 'Save'}</button></div></td>
    </tr>
  )
}
