const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

// Load environment variables
dotenv.config();

const User = require('../models/User');
const Farmer = require('../models/Farmer');
const Category = require('../models/Category');
const Product = require('../models/Product');
const connectDB = require('../config/db');

const seedData = async () => {
  try {
    // Connect to DB
    await connectDB();

    // Clean existing data
    console.log('Cleaning existing collection documents...');
    await User.deleteMany();
    await Farmer.deleteMany();
    await Category.deleteMany();
    await Product.deleteMany();

    // Seed Categories
    console.log('Seeding categories...');
    const categoriesList = [
      {
        name: 'Vegetables',
        description: 'Fresh organic greens, root vegetables and more straight from farm soil.',
        icon: 'carrot',
        image: 'https://images.unsplash.com/photo-1597362925123-77861d3fbac7?auto=format&fit=crop&w=800&q=90',
      },
      {
        name: 'Fruits',
        description: 'Naturally sweetened, tree-ripened fresh seasonal fruits.',
        icon: 'apple',
        image: 'https://images.unsplash.com/photo-1619546813926-a78fa6372cd2?auto=format&fit=crop&w=800&q=90',
      },
      {
        name: 'Grains & Rice',
        description: 'Wheat, basmati rice, lentils, oats, and organic local grains.',
        icon: 'wheat',
        image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=90',
      },
      {
        name: 'Millets',
        description: 'Nutrient-rich, sustainable finger millets, pearl millets and sorghum.',
        icon: 'sprout',
        image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=90',
      },
      {
        name: 'Dairy & Milk',
        description: 'Pure farm-fresh cow milk, homemade ghee, paneer, and butter.',
        icon: 'milk',
        image: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=800&q=90',
      },
      {
        name: 'Eggs & Honey',
        description: 'Free-range poultry eggs and raw wild forest honey.',
        icon: 'egg',
        image: 'https://images.unsplash.com/photo-1506976785307-8732e854ad03?auto=format&fit=crop&w=800&q=90',
      },
    ];

    const seededCategories = await Category.create(categoriesList);
    console.log('Categories seeded.');

    // Seed Farmer Users
    console.log('Seeding farmers...');
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('password123', salt);

    const f1User = await User.create({
      name: 'Ramesh Gowda',
      email: 'ramesh@farmdirect.com',
      password: passwordHash,
      role: 'farmer',
      isVerified: true
    });

    const f1Profile = await Farmer.create({
      user: f1User._id,
      phone: '9988776651',
      village: 'Mandya Rural',
      address: 'Plot 4, Sugar Lane, Mandya District, Karnataka',
      experience: 12,
      farmSize: 8,
      bio: 'Farming with traditional organic compost. Dedicated to chemical-free sugarcane, premium millets, and fresh greens.',
      organicCertified: true,
      photo: 'https://images.unsplash.com/photo-1563170351-be82bc888bb4?auto=format&fit=crop&w=400&q=90',
      location: {
        type: 'Point',
        coordinates: [76.8994, 12.5218] // near Bangalore / Mandya
      }
    });

    const f2User = await User.create({
      name: 'Anila Devi',
      email: 'anila@farmdirect.com',
      password: passwordHash,
      role: 'farmer',
      isVerified: true
    });

    const f2Profile = await Farmer.create({
      user: f2User._id,
      phone: '9988776652',
      village: 'Devalapura',
      address: 'Site 82, Ghee Farm, Devalapura, Tumkur, Karnataka',
      experience: 8,
      farmSize: 5,
      bio: 'Focused on sustainable free-range poultry dairy products. Producing homemade butter and forest honey.',
      organicCertified: true,
      photo: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=90',
      location: {
        type: 'Point',
        coordinates: [77.1006, 13.3379] // Tumkur
      }
    });

    // Seed Normal Customer User
    console.log('Seeding customer user...');
    await User.create({
      name: 'Clark Devil',
      email: 'clark@farmdirect.com',
      password: passwordHash,
      role: 'customer',
      isVerified: true
    });

    // Seed Admin User
    console.log('Seeding admin user...');
    await User.create({
      name: 'FarmDirect Admin',
      email: 'admin@farmdirect.com',
      password: passwordHash,
      role: 'admin',
      isVerified: true
    });

    // Seed Products
    console.log('Seeding products...');
    const catVeg = seededCategories.find(c => c.name === 'Vegetables')._id;
    const catFruit = seededCategories.find(c => c.name === 'Fruits')._id;
    const catGrain = seededCategories.find(c => c.name === 'Grains & Rice')._id;
    const catDairy = seededCategories.find(c => c.name === 'Dairy & Milk')._id;
    const catHoney = seededCategories.find(c => c.name === 'Eggs & Honey')._id;
    const catMillet = seededCategories.find(c => c.name === 'Millets')._id;

    const productsList = [
      {
        name: 'Organic Sweet Sugarcane',
        description: 'Direct sugarcane stalks, rich in minerals, fresh from Mandya fields.',
        category: catVeg,
        price: 34,
        unit: 'kg',
        stock: 500,
        images: ['images/sugarcane.jpg'],
        farmer: f1Profile._id,
        isOrganic: true,
        nutritionInfo: 'Sugar: 12g, Iron: 1mg',
        rating: 4.8,
        reviewsCount: 15
      },
      {
        name: 'Fresh Spinach Greens',
        description: 'Leafy organic spinach bunch, packed with iron, harvested post-order.',
        category: catVeg,
        price: 20,
        unit: 'Bunch',
        stock: 80,
        images: ['https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=800&q=90'],
        farmer: f1Profile._id,
        isOrganic: true,
        nutritionInfo: 'Iron: 2.7mg, Vitamin A: 9377 IU',
        rating: 4.5,
        reviewsCount: 8
      },
      {
        name: 'Premium Basmati Rice',
        description: 'Long-grain fragrant aged basmati rice grown using organic soil compost.',
        category: catGrain,
        price: 120,
        unit: 'kg',
        stock: 200,
        images: ['https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=90'],
        farmer: f1Profile._id,
        isOrganic: true,
        nutritionInfo: 'Carbs: 45g, Protein: 4g',
        rating: 4.9,
        reviewsCount: 22
      },
      {
        name: 'Fresh Cow Milk',
        description: 'Whole cow milk raw and unpasteurized. Pure dairy direct from village cows.',
        category: catDairy,
        price: 65,
        unit: 'Litre',
        stock: 120,
        images: ['https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=800&q=90'],
        farmer: f2Profile._id,
        isOrganic: true,
        nutritionInfo: 'Calcium: 125mg, Fat: 3.5g',
        rating: 4.7,
        reviewsCount: 19
      },
      {
        name: 'Pure Wild Forest Honey',
        description: 'Raw honey extracted directly from bee-hives in Tumkur forest buffers.',
        category: catHoney,
        price: 320,
        unit: 'kg',
        stock: 45,
        images: ['https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=800&q=90'],
        farmer: f2Profile._id,
        isOrganic: true,
        nutritionInfo: 'Calories: 304, Potassium: 52mg',
        rating: 5.0,
        reviewsCount: 31
      },
      {
        name: 'Organic Red Apples',
        description: 'Sweet and crunchy crimson red apples grown without chemical sprays.',
        category: catFruit,
        price: 180,
        unit: 'kg',
        stock: 150,
        images: ['https://images.unsplash.com/photo-1619546813926-a78fa6372cd2?auto=format&fit=crop&w=800&q=90'],
        farmer: f2Profile._id,
        isOrganic: true,
        nutritionInfo: 'Vitamin C: 4.6mg, Sugar: 10g',
        rating: 4.6,
        reviewsCount: 14
      },
      {
        name: 'Organic Heirloom Rainbow Tomatoes',
        description: 'Vibrant mix of red, yellow, and purple heirloom tomatoes. Naturally sweet and juicy.',
        category: catVeg,
        price: 65,
        unit: 'kg',
        stock: 150,
        images: ['https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=90'],
        farmer: f1Profile._id,
        isOrganic: true,
        nutritionInfo: 'Vitamin C: 13.7mg, Lycopene: 3mg',
        rating: 4.6,
        reviewsCount: 12
      },
      {
        name: 'Wild-Harvested Shiitake Mushrooms',
        description: 'Earthly, flavorful organic shiitake mushrooms grown on oak logs.',
        category: catVeg,
        price: 120,
        unit: 'Pack',
        stock: 80,
        images: ['https://images.unsplash.com/photo-1570527140771-020891229bb4?auto=format&fit=crop&w=800&q=90'],
        farmer: f1Profile._id,
        isOrganic: true,
        nutritionInfo: 'Vitamin D: 82 IU, Fiber: 2.1g',
        rating: 4.8,
        reviewsCount: 9
      },
      {
        name: 'Crisp Premium Butterhead Lettuce',
        description: 'Hydrated, soil-grown crisp green butterhead lettuce, hand-harvested.',
        category: catVeg,
        price: 30,
        unit: 'piece',
        stock: 100,
        images: ['https://images.unsplash.com/photo-1622206151226-18ca2c9ab4a1?auto=format&fit=crop&w=800&q=90'],
        farmer: f1Profile._id,
        isOrganic: true,
        nutritionInfo: 'Vitamin A: 1670 IU, Fiber: 1.2g',
        rating: 4.5,
        reviewsCount: 14
      },
      {
        name: 'Royal Golden Honey Papaya',
        description: 'Exquisitely sweet, tree-ripened organic papayas with smooth golden flesh.',
        category: catFruit,
        price: 75,
        unit: 'kg',
        stock: 120,
        images: ['https://images.unsplash.com/photo-1610832958506-ee56336191ec?auto=format&fit=crop&w=800&q=90'],
        farmer: f2Profile._id,
        isOrganic: true,
        nutritionInfo: 'Vitamin C: 60.9mg, Folate: 37mcg',
        rating: 4.7,
        reviewsCount: 28
      },
      {
        name: 'Exotic Ruby Dragonfruit',
        description: 'Organic dragonfruit with deep purple-red flesh and a refreshing sweet flavor.',
        category: catFruit,
        price: 220,
        unit: 'kg',
        stock: 90,
        images: ['https://images.unsplash.com/photo-1527324688151-0e627063f291?auto=format&fit=crop&w=800&q=90'],
        farmer: f2Profile._id,
        isOrganic: true,
        nutritionInfo: 'Iron: 1.9mg, Magnesium: 40mg',
        rating: 4.9,
        reviewsCount: 11
      },
      {
        name: 'Sun-Drenched Golden Apricots',
        description: 'Sweet, velvet-skinned fresh organic apricots harvested from mountain valleys.',
        category: catFruit,
        price: 190,
        unit: 'kg',
        stock: 110,
        images: ['https://images.unsplash.com/photo-1501159727474-459d816796c7?auto=format&fit=crop&w=800&q=90'],
        farmer: f2Profile._id,
        isOrganic: true,
        nutritionInfo: 'Vitamin A: 1926 IU, Potassium: 259mg',
        rating: 4.7,
        reviewsCount: 16
      },
      {
        name: 'Premium Golden Proso Millet',
        description: 'Nutrient-rich, unpolished proso millet grains from sustainable farms.',
        category: catMillet,
        price: 70,
        unit: 'kg',
        stock: 250,
        images: ['https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=90'],
        farmer: f1Profile._id,
        isOrganic: true,
        nutritionInfo: 'Protein: 11.5g, Iron: 4.8mg',
        rating: 4.5,
        reviewsCount: 7
      },
      {
        name: 'Heritage Barnyard Millet',
        description: 'Traditional ancient grain containing rich digestible protein and high dietary fiber.',
        category: catMillet,
        price: 80,
        unit: 'kg',
        stock: 300,
        images: ['https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=90'],
        farmer: f1Profile._id,
        isOrganic: true,
        nutritionInfo: 'Fiber: 8.5g, Calcium: 20mg',
        rating: 4.8,
        reviewsCount: 20
      },
      {
        name: 'Ancient Stone-Ground Kodo Millet',
        description: 'High-fiber, mineral-dense organic kodo millet grain, hand-winnowed.',
        category: catMillet,
        price: 90,
        unit: 'kg',
        stock: 280,
        images: ['https://images.unsplash.com/photo-1543257580-7269da773bf5?auto=format&fit=crop&w=800&q=90'],
        farmer: f1Profile._id,
        isOrganic: true,
        nutritionInfo: 'Iron: 1.7mg, Phosphorus: 290mg',
        rating: 4.6,
        reviewsCount: 13
      },
      {
        name: 'A2 Premium Vedic Buffalo Ghee',
        description: 'Rich, granular, white A2 buffalo ghee prepared using traditional wooden churns.',
        category: catDairy,
        price: 950,
        unit: 'Litre',
        stock: 50,
        images: ['https://images.unsplash.com/photo-1627308595229-7830a5c91f9f?auto=format&fit=crop&w=800&q=90'],
        farmer: f2Profile._id,
        isOrganic: true,
        nutritionInfo: 'Fat: 99.8g, Vitamin E: 2.8mg',
        rating: 4.9,
        reviewsCount: 42
      },
      {
        name: 'Artisanal Cultured Farm Butter',
        description: 'Rich and creamy yellow butter hand-churned from organic fresh curd.',
        category: catDairy,
        price: 150,
        unit: 'Pack',
        stock: 70,
        images: ['https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?auto=format&fit=crop&w=800&q=90'],
        farmer: f2Profile._id,
        isOrganic: true,
        nutritionInfo: 'Protein: 0.85g, Calcium: 24mg',
        rating: 4.8,
        reviewsCount: 24
      },
      {
        name: 'Forbidden Organic Black Rice',
        description: 'Nutrient-rich ancient black rice, sweet and nutty flavor, loaded with anthocyanins.',
        category: catGrain,
        price: 180,
        unit: 'kg',
        stock: 150,
        images: ['https://images.unsplash.com/photo-1536304997881-a372c179924b?auto=format&fit=crop&w=800&q=90'],
        farmer: f1Profile._id,
        isOrganic: true,
        nutritionInfo: 'Anthocyanin: 250mg, Fiber: 4.7g',
        rating: 4.7,
        reviewsCount: 18
      },
      {
        name: 'Raw Wild Forest Honeycomb',
        description: '100% natural, unprocessed edible honeycomb cut directly from deep forest hives.',
        category: catHoney,
        price: 450,
        unit: 'Piece',
        stock: 30,
        images: ['https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=800&q=90'],
        farmer: f2Profile._id,
        isOrganic: true,
        nutritionInfo: 'Sugars: 17g, Minerals: 0.2g',
        rating: 4.9,
        reviewsCount: 22
      },
      {
        name: 'Free-Range Organic Quail Eggs',
        description: 'Nutritious, speckle-shelled quail eggs, rich in protein and vitamins.',
        category: catHoney,
        price: 120,
        unit: 'Pack',
        stock: 100,
        images: ['https://images.unsplash.com/photo-1516448424440-9dbca97779c1?auto=format&fit=crop&w=800&q=90'],
        farmer: f2Profile._id,
        isOrganic: true,
        nutritionInfo: 'Protein: 13g, Vitamin B12: 1.6mcg',
        rating: 4.6,
        reviewsCount: 10
      },
      {
        name: 'Organic Fresh Lemongrass',
        description: 'Zesty, citrusy fresh lemongrass stalks, ideal for herbal teas and culinary use.',
        category: catVeg,
        price: 25,
        unit: 'Bunch',
        stock: 120,
        images: ['https://images.unsplash.com/photo-1536882240095-0379873feb4e?auto=format&fit=crop&w=800&q=90'],
        farmer: f1Profile._id,
        isOrganic: true,
        nutritionInfo: 'Folate: 75mcg, Potassium: 723mg',
        rating: 4.7,
        reviewsCount: 15
      }
    ];

    await Product.create(productsList);
    console.log('Products seeded.');

    console.log('Seeding Database Completed Successfully!');
    if (require.main === module) {
      process.exit(0);
    }
  } catch (error) {
    console.error('Error seeding dataset:', error);
    if (require.main === module) {
      process.exit(1);
    } else {
      throw error;
    }
  }
};

if (require.main === module) {
  seedData();
} else {
  module.exports = seedData;
}
