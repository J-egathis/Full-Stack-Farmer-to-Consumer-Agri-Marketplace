const mongoose = require('mongoose');

const CategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a category name'],
      unique: true,
      trim: true,
    },
    slug: {
      type: String,
      unique: true,
    },
    description: {
      type: String,
    },
    image: {
      type: String,
      default: '',
    },
    icon: {
      type: String,
      default: '', // SVG markup or icon name (lucide/font-awesome style icon name)
    },
  },
  {
    timestamps: true,
  }
);

// Pre-save to create slug
CategorySchema.pre('save', function (next) {
  this.slug = this.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  next();
});

module.exports = mongoose.model('Category', CategorySchema);
