const express = require('express');
const jobPostingController = require('../controllers/jobPosting.controller');
const { requireInternalService, verifyRequiredActingToken } = require('../middleware/internalServiceAuth');


const router = express.Router();

// Public listing
router.get('/', jobPostingController.getAllJobPostings);

// Protected listing
router.get(
  '/my-postings',
  requireInternalService,
  verifyRequiredActingToken,
  jobPostingController.getMyJobPostings
);

// Public detail
router.get('/:id', jobPostingController.getJobPostingById);

// Protected routes - Admin/Recruiter only
router.post(
  '/',
  requireInternalService,
  verifyRequiredActingToken,
  jobPostingController.createJobPosting
);

router.put(
  '/:id',
  requireInternalService,
  verifyRequiredActingToken,
  jobPostingController.updateJobPosting
);

router.patch(
  '/:id',
  requireInternalService,
  verifyRequiredActingToken,
  jobPostingController.updateJobPosting
);

router.delete(
  '/:id',
  requireInternalService,
  verifyRequiredActingToken,
  jobPostingController.deleteJobPosting
);

// Admin only
router.get(
  '/admin/stats',
  requireInternalService,
  verifyRequiredActingToken,
  jobPostingController.getJobStats
);

module.exports = router;