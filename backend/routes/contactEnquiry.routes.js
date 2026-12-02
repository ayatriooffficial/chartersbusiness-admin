const express = require('express');
const mongoose = require('mongoose');
const { rateLimit } = require('express-rate-limit');
const ApiError = require('../utils/ApiError.js');
const contactEnquiryController = require('../controllers/contactEnquiry.controller.js');
const { protect, requireAdmin } = require('../middleware/auth.js');

const router = express.Router();

const contactEnquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many enquiries from this connection. Please try again later or email admission@chartersunion.com.',
  },
});

// Public route - Submit contact enquiry
router.post('/', contactEnquiryLimiter, contactEnquiryController.submitContactEnquiry);

const validateId = (req, res, next) => {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    return next(new ApiError(400, 'Invalid contact enquiry ID'));
  }
  next();
};

// Admin only routes
router.get('/stats', protect, requireAdmin, contactEnquiryController.getContactEnquiryStats);
router.get('/', protect, requireAdmin, contactEnquiryController.getAllContactEnquiries);
router.get('/:id', protect, requireAdmin, validateId, contactEnquiryController.getContactEnquiryById);
router.put('/:id/status', protect, requireAdmin, validateId, contactEnquiryController.updateContactEnquiryStatus);
router.delete('/:id', protect, requireAdmin, validateId, contactEnquiryController.deleteContactEnquiry);

module.exports = router;
