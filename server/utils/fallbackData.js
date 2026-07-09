const fallbackCategories = [
  {
    _id: '64ab05001234567890111111',
    name: 'Vegetables',
    slug: 'vegetables',
    description: 'Fresh organic greens, root vegetables and more straight from farm soil.',
    icon: 'carrot',
    image: 'https://images.unsplash.com/photo-1597362925123-77861d3fbac7?auto=format&fit=crop&w=400&q=80',
  },
  {
    _id: '64ab05001234567890111112',
    name: 'Fruits',
    slug: 'fruits',
    description: 'Naturally sweetened, tree-ripened fresh seasonal fruits.',
    icon: 'apple',
    image: 'https://images.unsplash.com/photo-1619546813926-a78fa6372cd2?auto=format&fit=crop&w=400&q=80',
  },
  {
    _id: '64ab05001234567890111113',
    name: 'Grains & Rice',
    slug: 'grains-rice',
    description: 'Wheat, basmati rice, lentils, oats, and organic local grains.',
    icon: 'wheat',
    image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=400&q=80',
  },
  {
    _id: '64ab05001234567890111114',
    name: 'Millets',
    slug: 'millets',
    description: 'Nutrient-rich, sustainable finger millets, pearl millets and sorghum.',
    icon: 'sprout',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=400&q=80',
  },
  {
    _id: '64ab05001234567890111115',
    name: 'Dairy & Milk',
    slug: 'dairy-milk',
    description: 'Pure farm-fresh cow milk, homemade ghee, paneer, and butter.',
    icon: 'milk',
    image: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=400&q=80',
  },
  {
    _id: '64ab05001234567890111116',
    name: 'Eggs & Honey',
    slug: 'eggs-honey',
    description: 'Free-range poultry eggs and raw wild forest honey.',
    icon: 'egg',
    image: 'https://images.unsplash.com/photo-1506976785307-8732e854ad03?auto=format&fit=crop&w=400&q=80',
  }
];

const fallbackFarmers = [
  {
    _id: '64ab05001234567890111131',
    user: {
      _id: '64ab05001234567890111101',
      name: 'Ramesh Gowda',
      email: 'ramesh@farmdirect.com'
    },
    phone: '9988776651',
    village: 'Mandya Rural',
    address: 'Plot 4, Sugar Lane, Mandya District, Karnataka',
    experience: 12,
    farmSize: 8,
    bio: 'Farming with traditional organic compost. Dedicated to chemical-free sugarcane, premium millets, and fresh greens.',
    organicCertified: true,
    ratings: 4.8,
    reviewsCount: 15,
    photo: 'https://images.unsplash.com/photo-1563170351-be82bc888bb4?auto=format&fit=crop&w=200&q=80',
    location: {
      type: 'Point',
      coordinates: [76.8994, 12.5218]
    }
  },
  {
    _id: '64ab05001234567890111132',
    user: {
      _id: '64ab05001234567890111102',
      name: 'Anila Devi',
      email: 'anila@farmdirect.com'
    },
    phone: '9988776652',
    village: 'Devalapura',
    address: 'Site 82, Ghee Farm, Devalapura, Tumkur, Karnataka',
    experience: 8,
    farmSize: 5,
    bio: 'Focused on sustainable free-range poultry dairy products. Producing homemade butter and forest honey.',
    organicCertified: true,
    ratings: 4.7,
    reviewsCount: 19,
    photo: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
    location: {
      type: 'Point',
      coordinates: [77.1006, 13.3379]
    }
  }
];

const fallbackProducts = [
  {
    _id: '64ab05001234567890111121',
    name: 'Organic Sweet Sugarcane',
    description: 'Direct sugarcane stalks, rich in minerals, fresh from Mandya fields.',
    category: { _id: '64ab05001234567890111111', name: 'Vegetables', slug: 'vegetables' },
    price: 35,
    unit: 'kg',
    stock: 500,
    images: ['https://images.unsplash.com/photo-1595855759920-86582396756a?auto=format&fit=crop&w=400&q=80'],
    farmer: fallbackFarmers[0],
    isOrganic: true,
    nutritionInfo: 'Sugar: 12g, Iron: 1mg',
    rating: 4.8,
    reviewsCount: 15,
    createdAt: new Date().toISOString()
  },
  {
    _id: '64ab05001234567890111122',
    name: 'Fresh Spinach Greens',
    description: 'Leafy organic spinach bunch, packed with iron, harvested post-order.',
    category: { _id: '64ab05001234567890111111', name: 'Vegetables', slug: 'vegetables' },
    price: 20,
    unit: 'Bunch',
    stock: 80,
    images: ['https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=400&q=80'],
    farmer: fallbackFarmers[0],
    isOrganic: true,
    nutritionInfo: 'Iron: 2.7mg, Vitamin A: 9377 IU',
    rating: 4.5,
    reviewsCount: 8,
    createdAt: new Date().toISOString()
  },
  {
    _id: '64ab05001234567890111123',
    name: 'Premium Basmati Rice',
    description: 'Long-grain fragrant aged basmati rice grown using organic soil compost.',
    category: { _id: '64ab05001234567890111113', name: 'Grains & Rice', slug: 'grains-rice' },
    price: 120,
    unit: 'kg',
    stock: 200,
    images: ['https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=400&q=80'],
    farmer: fallbackFarmers[0],
    isOrganic: true,
    nutritionInfo: 'Carbs: 45g, Protein: 4g',
    rating: 4.9,
    reviewsCount: 22,
    createdAt: new Date().toISOString()
  },
  {
    _id: '64ab05001234567890111124',
    name: 'Fresh Cow Milk',
    description: 'Whole cow milk raw and unpasteurized. Pure dairy direct from village cows.',
    category: { _id: '64ab05001234567890111115', name: 'Dairy & Milk', slug: 'dairy-milk' },
    price: 65,
    unit: 'Litre',
    stock: 120,
    images: ['https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=400&q=80'],
    farmer: fallbackFarmers[1],
    isOrganic: true,
    nutritionInfo: 'Calcium: 125mg, Fat: 3.5g',
    rating: 4.7,
    reviewsCount: 19,
    createdAt: new Date().toISOString()
  },
  {
    _id: '64ab05001234567890111125',
    name: 'Pure Wild Forest Honey',
    description: 'Raw honey extracted directly from bee-hives in Tumkur forest buffers.',
    category: { _id: '64ab05001234567890111116', name: 'Eggs & Honey', slug: 'eggs-honey' },
    price: 320,
    unit: 'kg',
    stock: 45,
    images: ['https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=400&q=80'],
    farmer: fallbackFarmers[1],
    isOrganic: true,
    nutritionInfo: 'Calories: 304, Potassium: 52mg',
    rating: 5.0,
    reviewsCount: 31,
    createdAt: new Date().toISOString()
  },
  {
    _id: '64ab05001234567890111126',
    name: 'Organic Red Apples',
    description: 'Sweet and crunchy crimson red apples grown without chemical sprays.',
    category: { _id: '64ab05001234567890111112', name: 'Fruits', slug: 'fruits' },
    price: 180,
    unit: 'kg',
    stock: 150,
    images: ['https://images.unsplash.com/photo-1619546813926-a78fa6372cd2?auto=format&fit=crop&w=400&q=80'],
    farmer: fallbackFarmers[1],
    isOrganic: true,
    nutritionInfo: 'Vitamin C: 4.6mg, Sugar: 10g',
    rating: 4.6,
    reviewsCount: 14,
    createdAt: new Date().toISOString()
  }
];

module.exports = {
  fallbackCategories,
  fallbackFarmers,
  fallbackProducts
};
