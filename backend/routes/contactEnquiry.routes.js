const express = require('express');
const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError.js');
const contactEnquiryController = require('../controllers/contactEnquiry.controller.js');
const { protect, requireAdmin } = require('../middleware/auth.js');

const router = express.Router();

// Public route - Submit contact enquiry
router.post('/', contactEnquiryController.submitContactEnquiry);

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
