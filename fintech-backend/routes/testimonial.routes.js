const express = require("express");
const { body, param } = require("express-validator");
const router = express.Router();
const Testimonial = require("../models/Testimonial");
const { protect, authorize, optionalAuth } = require("../middleware/auth");
const validate = require("../middleware/validate");

const adminOnly = [protect, authorize("admin")];
const validId = param("id").isMongoId().withMessage("Invalid testimonial id");

const validFields = [
  body("name").isString().trim().notEmpty().withMessage("Name is required")
    .isLength({ max: 100 }).withMessage("Name is too long"),
  body("role").isString().trim().notEmpty().withMessage("Role or company is required")
    .isLength({ max: 150 }).withMessage("Role or company is too long"),
  body("type").isIn(["video", "photo", "text"]).withMessage("Invalid testimonial type"),
  body("content").isString().trim().notEmpty().withMessage("Content is required")
    .isLength({ max: 5000 }).withMessage("Content is too long"),
  // Used as a link and iframe address on the public site, so only web URLs
  body("content")
    .if(body("type").equals("video"))
    .isURL({ protocols: ["http", "https"], require_protocol: true })
    .withMessage("Video must be a full http(s) URL"),
  body("status").optional().isIn(["active", "inactive"]).withMessage("Invalid status"),
];

// @route   GET /api/testimonials
// @desc    Get testimonials (admins also see inactive ones)
// @access  Public
router.get("/", optionalAuth, async (req, res) => {
  try {
    const filter = req.user?.role === "admin" ? {} : { status: "active" };
    const testimonials = await Testimonial.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, count: testimonials.length, data: testimonials });
  } catch (error) {
    console.error("List testimonials error:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
});

// @route   POST /api/testimonials
// @desc    Create a new testimonial
// @access  Private (Admin)
router.post("/", adminOnly, validFields, validate, async (req, res) => {
  try {
    const { name, role, type, content, status } = req.body;
    const testimonial = await Testimonial.create({ name, role, type, content, status });
    res.status(201).json({ success: true, data: testimonial });
  } catch (error) {
    console.error("Create testimonial error:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
});

// @route   PUT /api/testimonials/:id
// @desc    Update a testimonial
// @access  Private (Admin)
router.put("/:id", adminOnly, validId, validFields, validate, async (req, res) => {
  try {
    const testimonial = await Testimonial.findById(req.params.id);

    if (!testimonial) {
      return res.status(404).json({ success: false, message: "Testimonial not found" });
    }

    const { name, role, type, content, status } = req.body;
    testimonial.set({ name, role, type, content, status: status || testimonial.status });
    await testimonial.save();

    res.json({ success: true, data: testimonial });
  } catch (error) {
    console.error("Update testimonial error:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
});

// @route   DELETE /api/testimonials/:id
// @desc    Delete a testimonial
// @access  Private (Admin)
router.delete("/:id", adminOnly, validId, validate, async (req, res) => {
  try {
    const testimonial = await Testimonial.findById(req.params.id);

    if (!testimonial) {
      return res.status(404).json({ success: false, message: "Testimonial not found" });
    }

    await testimonial.deleteOne();

    res.json({ success: true, data: {} });
  } catch (error) {
    console.error("Delete testimonial error:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
});

module.exports = router;
