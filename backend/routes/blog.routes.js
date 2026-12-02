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
    const requestedLimit = Number(req.query.limit ?? 10);

    if (!Number.isSafeInteger(page) || page < 1 ||
        !Number.isSafeInteger(requestedLimit) || requestedLimit < 1 ||
        !Number.isSafeInteger((page - 1) * requestedLimit)) {
        throw new ApiError(400, 'Page and limit must be positive integers');
    }

    const limit = Math.min(requestedLimit, 100);
    const skip = (page - 1) * limit;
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

    // The site links blogs by title slug (e.g. /blogs/ai-agent-frameworks-...),
    // so a non-ObjectId id is a slug, not a missing blog. Slug rule matches
    // the frontend's slugify (src/data/staticBlogs.ts).
    if (!mongoose.isObjectIdOrHexString(id)) {
        const slugify = (text) =>
            text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
        const blogs = await Blog.find(approvedBlogs()).lean();
        const blog = blogs.find((b) => slugify(b.title) === id);
        if (!blog) {
            throw new ApiError(404, 'Blog not found');
        }
        return res.status(200).json(new ApiResponse(200, blog, 'Blog retrieved successfully'));
    }

    const blog = await Blog.findOne({ ...approvedBlogs(), _id: id }).lean();
    if (!blog) {
        throw new ApiError(404, 'Blog not found');
    }

    res.status(200).json(new ApiResponse(200, blog, 'Blog retrieved successfully'));
}));

module.exports = router;
