const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: true,
      unique: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    products: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Product',
          required: true,
        },
        quantity: {
          type: Number,
          required: true,
          min: [1, 'Quantity must be at least 1'],
        },
        price: {
          type: Number,
          required: true,
        },
        farmer: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Farmer',
          required: true,
        },
      },
    ],
    totalAmount: {
      type: Number,
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
    },
    paymentMethod: {
      type: String,
      enum: ['cod', 'razorpay'],
      default: 'cod',
    },
    paymentId: {
      type: String, // Store Razorpay Payment ID or Transaction ID
      default: null,
    },
    deliveryAddress: {
      name: { type: String, required: true },
      phone: { type: String, required: true },
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      zipCode: { type: String, required: true },
      country: { type: String, default: 'India' },
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'packed', 'shipped', 'delivered', 'cancelled'],
      default: 'pending',
    },
    timeline: [
      {
        status: {
          type: String,
          enum: ['pending', 'accepted', 'packed', 'shipped', 'delivered', 'cancelled'],
        },
        timestamp: {
          type: Date,
          default: Date.now,
        },
        note: {
          type: String,
          default: '',
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Pre-save to auto-initialize the first item in timeline
OrderSchema.pre('save', function (next) {
  if (this.isNew && this.timeline.length === 0) {
    this.timeline.push({
      status: 'pending',
      timestamp: new Date(),
      note: 'Order placed successfully.',
    });
  }
  next();
});

module.exports = mongoose.model('Order', OrderSchema);
