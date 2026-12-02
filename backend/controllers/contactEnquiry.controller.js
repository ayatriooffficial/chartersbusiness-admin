const ContactEnquiry = require('../models/ContactEnquiry.model.js');
const asyncHandler = require('../utils/asyncHandler.js');
const ApiResponse = require('../utils/ApiResponse.js');
const ApiError = require('../utils/ApiError.js');
const { sendContactEnquiryNotification } = require('../services/email.service.js');

const statuses = ContactEnquiry.schema.path('status').enumValues;
const enquiryTypes = ContactEnquiry.schema.path('enquiryType').enumValues;
const courses = [
  'CBA (Certified Business Accountant)',
  'DGM (Digital Growth & Marketing)',
  'TBM (Technology & Business Management)',
];

exports.submitContactEnquiry = asyncHandler(async (req, res) => {
  if (typeof req.body?.website === 'string' && req.body.website.trim()) {
    return res.status(201).json(new ApiResponse(
      201, { id: null, status: 'new' }, 'Contact enquiry submitted successfully'
    ));
  }

  const {
    fullName, email, phone, enquiryType, course, companyName, message,
  } = req.body || {};

  const required = [fullName, email];
  if (required.some((value) => typeof value !== 'string' || !value.trim())) {
    throw new ApiError(400, 'Please provide your full name and email');
  }
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
    throw new ApiError(400, 'Please provide a valid email');
  }
  if (!enquiryTypes.includes(enquiryType)) {
    throw new ApiError(400, 'Please select a valid enquiry type');
  }

  const isBusiness = enquiryType === 'Business';
  if (isBusiness && (typeof companyName !== 'string' || !companyName.trim())) {
    throw new ApiError(400, 'Please provide your company name');
  }
  if (!isBusiness && (typeof course !== 'string' || !courses.includes(course.trim()))) {
    throw new ApiError(400, 'Please select a valid course');
  }

  const enquiry = new ContactEnquiry({
    fullName, email, phone, enquiryType,
    course: isBusiness ? '' : course,
    companyName: isBusiness ? companyName : '',
    message,
  });
  const validationError = enquiry.validateSync();
  if (validationError) {
    throw new ApiError(400, Object.values(validationError.errors)[0].message);
  }
  await enquiry.save();

  sendContactEnquiryNotification({
    fullName: enquiry.fullName,
    email: enquiry.email,
    phone: enquiry.phone,
    enquiryType: enquiry.enquiryType,
    course: enquiry.course,
    companyName: enquiry.companyName,
    message: enquiry.message,
  }).catch(() => {});

  res.status(201).json(new ApiResponse(
    201, { id: enquiry._id, status: enquiry.status }, 'Contact enquiry submitted successfully'
  ));
});

exports.getAllContactEnquiries = asyncHandler(async (req, res) => {
  const { status, enquiryType, page = 1, limit = 10, search } = req.query;
  const currentPage = Number(page);
  const pageSize = Number(limit);
  const offset = (currentPage - 1) * pageSize;
  if (!Number.isSafeInteger(currentPage) || currentPage < 1 ||
      !Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > 100 ||
      !Number.isSafeInteger(offset)) {
    throw new ApiError(400, 'Page must be a positive integer and limit must be between 1 and 100');
  }

  const query = {};
  if (status) {
    if (!statuses.includes(status)) {
      throw new ApiError(400, 'Invalid status value');
    }
    query.status = status;
  }
  if (enquiryType !== undefined) {
    if (!enquiryTypes.includes(enquiryType)) {
      throw new ApiError(400, 'Invalid enquiry type value');
    }
    query.enquiryType = enquiryType;
  }
  if (search) {
    if (typeof search !== 'string') {
      throw new ApiError(400, 'Search must be text');
    }
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.$or = ['fullName', 'email'].map((field) => ({
      [field]: { $regex: escapedSearch, $options: 'i' },
    }));
  }

  const [enquiries, total] = await Promise.all([
    ContactEnquiry.find(query).sort({ createdAt: -1, _id: -1 }).skip(offset).limit(pageSize),
    ContactEnquiry.countDocuments(query),
  ]);

  res.status(200).json(new ApiResponse(200, {
    enquiries,
    totalPages: Math.ceil(total / pageSize),
    currentPage,
    total,
    hasMore: offset + pageSize < total,
  }));
});

exports.getContactEnquiryById = asyncHandler(async (req, res) => {
  const enquiry = await ContactEnquiry.findById(req.params.id);
  if (!enquiry) {
    throw new ApiError(404, 'Contact enquiry not found');
  }
  res.status(200).json(new ApiResponse(200, enquiry, 'Contact enquiry retrieved successfully'));
});

exports.updateContactEnquiryStatus = asyncHandler(async (req, res) => {
  const { status, notes } = req.body || {};
  if (!statuses.includes(status)) {
    throw new ApiError(400, 'Invalid status value');
  }

  const updateData = { status };
  if (notes !== undefined) {
    if (typeof notes !== 'string') {
      throw new ApiError(400, 'Notes must be text');
    }
    updateData.notes = notes;
  }

  const enquiry = await ContactEnquiry.findByIdAndUpdate(
    req.params.id, updateData, { new: true, runValidators: true }
  );
  if (!enquiry) {
    throw new ApiError(404, 'Contact enquiry not found');
  }
  res.status(200).json(new ApiResponse(200, enquiry, 'Contact enquiry status updated successfully'));
});

exports.deleteContactEnquiry = asyncHandler(async (req, res) => {
  const enquiry = await ContactEnquiry.findByIdAndDelete(req.params.id);
  if (!enquiry) {
    throw new ApiError(404, 'Contact enquiry not found');
  }
  res.status(200).json(new ApiResponse(200, null, 'Contact enquiry deleted successfully'));
});

exports.getContactEnquiryStats = asyncHandler(async (req, res) => {
  const stats = await ContactEnquiry.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const formattedStats = { total: 0, new: 0, 'in-progress': 0, resolved: 0 };
  stats.forEach(({ _id, count }) => {
    formattedStats.total += count;
    if (statuses.includes(_id)) {
      formattedStats[_id] = count;
    }
  });

  res.status(200).json(new ApiResponse(200, formattedStats, 'Statistics retrieved successfully'));
});
