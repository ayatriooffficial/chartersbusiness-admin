const express = require('express');
const router = express.Router();

const {
  getUsers,
  updatePermissions,
  elevateUserToCandidate,
  deleteCandidate,
  getBlogs,
  updateBlogStatus,
  manuallyGenerateBlog,
} = require('../controllers/adminController');

const {
  createJobPosting,
  getAllJobPostings,
  getJobPostingById,
  updateJobPosting,
  deleteJobPosting,
  getMyJobPostings,
  getApplicationsForJobPosting,
} = require('../controllers/jobPosting.controller');

const {
  createInternshipPosting,
  getAllInternshipPostings,
  getInternshipPostingById,
  updateInternshipPosting,
  deleteInternshipPosting,
  getMyInternshipPostings,
  getAllApplicationsForInternship,
} = require('../controllers/internshipPosting.controller');

const {
  getAllApplications,
  updateApplicationStatus,
} = require('../controllers/jobApplication.controller');

const {
  protect,
  requireAdmin,
} = require('../middleware/auth');

router.use(protect, requireAdmin);

router.get('/users', getUsers);
router.patch('/users/:id/permissions', updatePermissions);
router.patch('/users/:id/elevate-candidate', elevateUserToCandidate);
router.delete('/users/:id', deleteCandidate);

router.get('/jobs', getAllJobPostings);
router.get('/jobs/my-postings', getMyJobPostings);
router.get('/jobs/:id', getJobPostingById);
router.post('/jobs', createJobPosting);
router.put('/jobs/:id', updateJobPosting);
router.patch('/jobs/:id', updateJobPosting);
router.delete('/jobs/:id', deleteJobPosting);
router.get('/jobs/:id/applications', getApplicationsForJobPosting);

router.get('/internships', getAllInternshipPostings);
router.get('/internships/my-postings', getMyInternshipPostings);
router.get('/internships/:id', getInternshipPostingById);
router.post('/internships', createInternshipPosting);
router.put('/internships/:id', updateInternshipPosting);
router.patch('/internships/:id', updateInternshipPosting);
router.delete('/internships/:id', deleteInternshipPosting);
router.get('/internships/:id/applications', getAllApplicationsForInternship);

router.get('/applications', getAllApplications);
router.patch('/applications/:id/status', updateApplicationStatus);
router.put('/applications/:id/status', updateApplicationStatus);

router.get('/blogs', getBlogs);
router.patch('/blogs/:id/status', updateBlogStatus);
router.post('/blogs/generate', manuallyGenerateBlog);

module.exports = router;
