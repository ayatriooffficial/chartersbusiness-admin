const express = require('express');
const mongoose = require('mongoose');
const Blog = require('../models/Blog.model');
const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');

const router = express.Router();

const approvedBlogs = () => ({
    status: 'approved',
    $or: [{ releasedAt: null }, { releasedAt: { $lte: new Date() } }],
});

router.get('/', asyncHandler(async (req, res) => {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);
    const skip = (page - 1) * limit;

    if (!Number.isSafeInteger(page) || page < 1 ||
        !Number.isSafeInteger(limit) || limit < 1 || !Number.isSafeInteger(skip)) {
        throw new ApiError(400, 'Page and limit must be positive integers');
    }

    const query = approvedBlogs();
    const [blogs, total] = await Promise.all([
        Blog.find(query).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean(),
        Blog.countDocuments(query),
    ]);

    res.status(200).json(new ApiResponse(200, {
        blogs,
        pagination: { total, page, pages: Math.ceil(total / limit), limit },
    }, 'Blogs retrieved successfully'));
}));

router.get('/:id', asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isObjectIdOrHexString(id)) {
        throw new ApiError(404, 'Blog not found');
    }

    const blog = await Blog.findOne({ ...approvedBlogs(), _id: id }).lean();
    if (!blog) {
        throw new ApiError(404, 'Blog not found');
    }

    res.status(200).json(new ApiResponse(200, blog, 'Blog retrieved successfully'));
}));

module.exports = router;
