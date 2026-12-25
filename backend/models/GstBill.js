const mongoose = require('mongoose');

const gstCounterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

const GstCounter = mongoose.models.GstCounter || mongoose.model('GstCounter', gstCounterSchema);

const gstBillItemSchema = new mongoose.Schema({
  serialNumber: { type: Number, required: true },
  item: { type: String, required: true, trim: true },
  description: { type: String, default: '', trim: true },
  hsnCode: { type: String, default: '4901', trim: true },
  rate: { type: Number, required: true, min: 0, default: 0 },
  quantity: { type: Number, required: true, min: 0, default: 0 },
  amount: { type: Number, required: true, min: 0, default: 0 },
});

const gstBillSchema = new mongoose.Schema(
  {
    billNumber: { type: Number, required: true, unique: true },
    companyName: { type: String, required: true, trim: true },
    companyGstNumber: { type: String, default: '', trim: true },
    phoneNumber: { type: String, default: '', trim: true },
    billDate: { type: Date, default: Date.now },
    items: { type: [gstBillItemSchema], default: [] },
    total: { type: Number, required: true, default: 0 },
    discount: { type: Number, default: 0, min: 0 },
    taxableAmount: { type: Number, default: 0, min: 0 },
    gstPercentage: { type: Number, default: 18, min: 0 },
    gstAmount: { type: Number, default: 0, min: 0 },
    grandTotal: { type: Number, required: true, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  {
    timestamps: true,
  }
);

gstBillSchema.index({ billNumber: -1 });
gstBillSchema.index({ createdAt: -1 });

const GstBill = mongoose.model('GstBill', gstBillSchema);

module.exports = { GstBill, GstCounter };
