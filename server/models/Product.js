const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a product name'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Please add a description'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    images: {
      type: [String],
      default: ['https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80'],
    },
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Farmer',
      required: true,
    },
    price: {
      type: Number,
      required: [true, 'Please add a price'],
    },
    unit: {
      type: String,
      default: 'kg', // kg, gram, piece, dozen, litre, etc.
    },
    stock: {
      type: Number,
      required: [true, 'Please add available stock quantity'],
      min: [0, 'Stock cannot be negative'],
      default: 0,
    },
    isOrganic: {
      type: Boolean,
      default: false,
    },
    nutritionInfo: {
      type: String, // Nutritional facts (e.g. "Carbohydrates: 20g, Protein: 2g, Calories: 89")
      default: '',
    },
    organicCertificateUrl: {
      type: String,
      default: '',
    },
    rating: {
      type: Number,
      default: 5.0,
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating must be at most 5'],
    },
    reviewsCount: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for search performance
ProductSchema.index({ name: 'text', description: 'text' });

module.exports = mongoose.model('Product', ProductSchema);
