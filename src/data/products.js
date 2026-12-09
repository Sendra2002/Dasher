const image = (id, w = 700, h = 700) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&h=${h}&q=82`

export const products = [
  { id: 1, name: 'Amul Taaza Milk', quantity: '1 litre', category: 'dairy', price: 68, originalPrice: 72, discount: 6, image: image('photo-1550583724-b2692b85b150') },
  { id: 2, name: 'Mother Dairy Curd', quantity: '400 g', category: 'dairy', price: 35, originalPrice: 38, discount: 8, image: image('photo-1488477181946-6428a0291777') },
  { id: 3, name: 'Fresh Bananas', quantity: '500 g', category: 'fruits', price: 44, originalPrice: 50, discount: 12, image: image('photo-1571771894821-ce9b6c11b08e') },
  { id: 4, name: 'Premium Red Apples', quantity: '4 pcs', category: 'fruits', price: 189, originalPrice: 220, discount: 14, image: image('photo-1560806887-1e4cd0b6cbd6') },
  { id: 5, name: 'Farm Fresh Tomatoes', quantity: '500 g', category: 'vegetables', price: 28, originalPrice: 35, discount: 20, image: image('photo-1546094096-0df4bcaaa812') },
  { id: 6, name: 'Baby Potatoes', quantity: '500 g', category: 'vegetables', price: 32, image: image('photo-1518977676601-b53f82aba655') },
  { id: 7, name: 'Red Onions', quantity: '1 kg', category: 'vegetables', price: 46, originalPrice: 52, discount: 12, image: image('photo-1587049633312-d628ae50a8ae') },
  { id: 8, name: 'Brown Bread', quantity: '400 g', category: 'bakery', price: 55, originalPrice: 60, discount: 8, image: image('photo-1509440159596-0249088772ff') },
  { id: 9, name: 'Farm Eggs', quantity: '6 pcs', category: 'dairy', price: 72, originalPrice: 78, discount: 8, image: image('photo-1518569656558-1f25e69d93d7') },
  { id: 10, name: "Lay's Classic Salted", quantity: '52 g', category: 'snacks', price: 20, image: image('photo-1566478989037-eec170784d0b') },
  { id: 11, name: 'Coca-Cola Zero', quantity: '750 ml', category: 'beverages', price: 40, originalPrice: 45, discount: 11, image: image('photo-1629203851122-3726ecdf080e') },
  { id: 12, name: 'Fresh Orange Juice', quantity: '1 litre', category: 'beverages', price: 120, originalPrice: 140, discount: 14, image: image('photo-1600271886742-f049cd451bba') },
  { id: 13, name: 'Malai Paneer', quantity: '200 g', category: 'dairy', price: 95, originalPrice: 105, discount: 10, image: image('photo-1631452180539-96aca7d4860c') },
  { id: 14, name: 'Hide & Seek Biscuits', quantity: '100 g', category: 'snacks', price: 30, image: image('photo-1499636136210-6f4ee915583e') },
  { id: 15, name: 'Maggi 2-Minute Noodles', quantity: '4 pack', category: 'snacks', price: 56, originalPrice: 60, discount: 7, image: image('photo-1612929633738-8fe44f7ec841') },
  { id: 16, name: 'India Gate Basmati Rice', quantity: '1 kg', category: 'household', price: 145, originalPrice: 160, discount: 9, image: image('photo-1586201375761-83865001e31c') },
  { id: 17, name: 'Aashirvaad Atta', quantity: '5 kg', category: 'household', price: 275, originalPrice: 290, discount: 5, image: image('photo-1509440159596-0249088772ff') },
  { id: 18, name: 'Amul Butter', quantity: '100 g', category: 'dairy', price: 58, image: image('photo-1589985270826-4b7bb135bc9d') },
  { id: 19, name: 'Croissant', quantity: '2 pcs', category: 'bakery', price: 110, originalPrice: 125, discount: 12, image: image('photo-1555507036-ab1f4038808a') },
  { id: 20, name: 'Green Tea', quantity: '25 bags', category: 'beverages', price: 185, originalPrice: 210, discount: 12, image: image('photo-1594631252845-29fc4cc8cde9') },
  { id: 21, name: 'Vitamin C Face Wash', quantity: '100 ml', category: 'personal', price: 249, originalPrice: 299, discount: 17, image: image('photo-1556228578-0d85b1a4d571') },
  { id: 22, name: 'Laundry Detergent', quantity: '1 kg', category: 'household', price: 220, originalPrice: 260, discount: 15, image: image('photo-1583907659441-addbe699e1c5') },
  { id: 23, name: 'Fresh Spinach', quantity: '250 g', category: 'vegetables', price: 24, image: image('photo-1576045057995-568f588f82fb') },
  { id: 24, name: 'Mixed Fruit Bowl', quantity: '500 g', category: 'fruits', price: 199, originalPrice: 230, discount: 13, image: image('photo-1490474418585-ba9bad8fd0ea') },
]
