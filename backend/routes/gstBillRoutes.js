const express = require('express');
const router = express.Router();
const {
  getNextBillNumber,
  getGstBills,
  getGstBillById,
  createGstBill,
  updateGstBill,
  deleteGstBill,
} = require('../controllers/gstBillController');
const { protect } = require('../middleware/authMiddleware');

const gstBillingAccess = (req, res, next) => {
  if (
    req.user &&
    (req.user.role === 'Admin' ||
      (Array.isArray(req.user.accessiblePages) &&
        req.user.accessiblePages.includes('GST Billing')))
  ) {
    return next();
  }
  return res.status(403).json({ message: 'Not authorized for GST Billing' });
};

router.get('/next-number', protect, gstBillingAccess, getNextBillNumber);
router.get('/', protect, gstBillingAccess, getGstBills);
router.get('/:id', protect, gstBillingAccess, getGstBillById);
router.post('/', protect, gstBillingAccess, createGstBill);
router.put('/:id', protect, gstBillingAccess, updateGstBill);
router.delete('/:id', protect, gstBillingAccess, deleteGstBill);

module.exports = router;
