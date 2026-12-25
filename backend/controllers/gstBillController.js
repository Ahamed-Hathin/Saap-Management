const { GstBill, GstCounter } = require('../models/GstBill');

const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

const normalizeBillPayload = (body) => {
  const companyName = (body.companyName || '').trim();
  const companyGstNumber = (body.companyGstNumber || '').trim().toUpperCase();
  const phoneNumber = (body.phoneNumber || '').trim();
  const rawItems = Array.isArray(body.items) ? body.items : [];

  const items = rawItems.map((it, idx) => {
    const rate = Math.max(0, Number(it.rate) || 0);
    const quantity = Math.max(0, Number(it.quantity) || 0);
    const amount = round2(rate * quantity);
    const hsnCode = it.hsnCode !== undefined && it.hsnCode !== null ? String(it.hsnCode).trim() : '4901';

    return {
      serialNumber: idx + 1,
      item: (it.item || '').trim(),
      description: (it.description || '').trim(),
      hsnCode,
      rate,
      quantity,
      amount,
    };
  });

  const total = round2(items.reduce((sum, it) => sum + it.amount, 0));
  const discount = round2(Math.max(0, Number(body.discount) || 0));
  const taxableAmount = round2(Math.max(0, total - discount));
  const gstPercentage =
    body.gstPercentage === '' || body.gstPercentage === null || body.gstPercentage === undefined
      ? 18
      : Math.max(0, Number(body.gstPercentage) || 0);
  const gstAmount = round2((taxableAmount * gstPercentage) / 100);
  const grandTotal = round2(taxableAmount + gstAmount);

  return {
    companyName,
    companyGstNumber,
    phoneNumber,
    billDate: body.billDate ? new Date(body.billDate) : new Date(),
    items,
    total,
    discount,
    taxableAmount,
    gstPercentage,
    gstAmount,
    grandTotal,
  };
};

const ensureCounterSynced = async () => {
  const counter = await GstCounter.findById('gst_bill_number');
  if (counter) return counter;

  const latestBill = await GstBill.findOne().sort({ billNumber: -1 }).select('billNumber').lean();
  const startSeq = latestBill ? latestBill.billNumber : 0;

  try {
    return await GstCounter.create({ _id: 'gst_bill_number', seq: startSeq });
  } catch (err) {
    // Handle race condition if another request created it simultaneously
    return await GstCounter.findById('gst_bill_number');
  }
};

const getNextBillNumber = async (req, res) => {
  try {
    const counter = await GstCounter.findById('gst_bill_number').lean();
    if (counter) {
      return res.json({ nextBillNumber: counter.seq + 1 });
    }
    const latestBill = await GstBill.findOne().sort({ billNumber: -1 }).select('billNumber').lean();
    return res.json({ nextBillNumber: latestBill ? latestBill.billNumber + 1 : 1 });
  } catch (error) {
    res.status(500).json({ message: 'Failed to get next bill number', error: error.message });
  }
};

const getGstBills = async (req, res) => {
  try {
    const bills = await GstBill.find().sort({ billNumber: -1 }).lean();
    res.json(bills);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch GST bills', error: error.message });
  }
};

const getGstBillById = async (req, res) => {
  try {
    const bill = await GstBill.findById(req.params.id).lean();
    if (!bill) {
      return res.status(404).json({ message: 'GST bill not found' });
    }
    res.json(bill);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch GST bill', error: error.message });
  }
};

const createGstBill = async (req, res) => {
  try {
    const normalized = normalizeBillPayload(req.body);

    if (!normalized.companyName) {
      return res.status(400).json({ message: 'Company Name is required' });
    }
    if (normalized.items.length === 0) {
      return res.status(400).json({ message: 'At least one item is required' });
    }
    for (let i = 0; i < normalized.items.length; i++) {
      if (!normalized.items[i].item) {
        return res.status(400).json({ message: `Item is required for row ${i + 1}` });
      }
    }

    await ensureCounterSynced();
    const counter = await GstCounter.findOneAndUpdate(
      { _id: 'gst_bill_number' },
      { $inc: { seq: 1 } },
      { new: true }
    );

    const bill = await GstBill.create({
      ...normalized,
      billNumber: counter.seq,
      createdBy: req.user?._id,
    });

    res.status(201).json(bill);
  } catch (error) {
    res.status(500).json({ message: 'Failed to create GST bill', error: error.message });
  }
};

const updateGstBill = async (req, res) => {
  try {
    const existing = await GstBill.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: 'GST bill not found' });
    }

    const normalized = normalizeBillPayload(req.body);

    if (!normalized.companyName) {
      return res.status(400).json({ message: 'Company Name is required' });
    }
    if (normalized.items.length === 0) {
      return res.status(400).json({ message: 'At least one item is required' });
    }
    for (let i = 0; i < normalized.items.length; i++) {
      if (!normalized.items[i].item) {
        return res.status(400).json({ message: `Item is required for row ${i + 1}` });
      }
    }

    existing.companyName = normalized.companyName;
    existing.companyGstNumber = normalized.companyGstNumber;
    existing.phoneNumber = normalized.phoneNumber;
    existing.billDate = req.body.billDate ? normalized.billDate : existing.billDate;
    existing.items = normalized.items;
    existing.total = normalized.total;
    existing.discount = normalized.discount;
    existing.taxableAmount = normalized.taxableAmount;
    existing.gstPercentage = normalized.gstPercentage;
    existing.gstAmount = normalized.gstAmount;
    existing.grandTotal = normalized.grandTotal;

    const updated = await existing.save();
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: 'Failed to update GST bill', error: error.message });
  }
};

const deleteGstBill = async (req, res) => {
  try {
    const bill = await GstBill.findByIdAndDelete(req.params.id);
    if (!bill) {
      return res.status(404).json({ message: 'GST bill not found' });
    }
    res.json({ message: 'GST bill deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete GST bill', error: error.message });
  }
};

module.exports = {
  getNextBillNumber,
  getGstBills,
  getGstBillById,
  createGstBill,
  updateGstBill,
  deleteGstBill,
};
