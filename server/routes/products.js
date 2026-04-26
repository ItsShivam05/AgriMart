const express = require("express");
const router = express.Router();
const Product = require("../models/Product");
const { authenticate, authorize } = require("../middleware/auth");

router.get("/", async (req, res) => {
  try {
    const {
      category,
      search,
      minPrice,
      maxPrice,
      sort,
      page = 1,
      limit = 12,
      supplier,
      featured,
    } = req.query;
    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit) || 12));

    let query = { isActive: true };
    if (category) query.category = category;
    if (supplier) query.supplier = supplier;
    if (featured === "true") query.isFeatured = true;
    if (search) {
      const esc = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.$or = [
        { name: { $regex: esc, $options: "i" } },
        { description: { $regex: esc, $options: "i" } },
        { brand: { $regex: esc, $options: "i" } },
      ];
    }
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    const sortMap = {
      "price-low": { price: 1 },
      "price-high": { price: -1 },
      rating: { "ratings.average": -1 },
      name: { name: 1 },
      newest: { createdAt: -1 },
    };
    const sortOpt = sortMap[sort] || { createdAt: -1 };

    const [total, products] = await Promise.all([
      Product.countDocuments(query),
      Product.find(query)
        .populate("supplier", "fullName companyName")
        .sort(sortOpt)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .select("-reviews"),
    ]);

    res.json({
      products,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
        limit: limitNum,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch products" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate("supplier", "fullName companyName email phone address")
      .populate("reviews.user", "fullName");
    if (!product) return res.status(404).json({ message: "Product not found" });
    if (!product.isActive)
      return res.status(404).json({ message: "This product has been removed" });
    res.json({ product });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch product" });
  }
});

router.post(
  "/",
  authenticate,
  authorize("supplier", "admin"),
  async (req, res) => {
    try {
      const product = new Product({ ...req.body, supplier: req.user._id });
      await product.save();
      res.status(201).json({ message: "Product created", product });
    } catch (error) {
      res
        .status(500)
        .json({ message: "Failed to create product", error: error.message });
    }
  },
);

router.put(
  "/:id",
  authenticate,
  authorize("supplier", "admin"),
  async (req, res) => {
    try {
      let query = { _id: req.params.id };
      if (req.user.role === "supplier") query.supplier = req.user._id;
      const updates = { ...req.body };
      delete updates._id;
      delete updates.supplier;
      delete updates.reviews;
      delete updates.ratings;
      updates.updatedAt = Date.now();
      const product = await Product.findOneAndUpdate(query, updates, {
        new: true,
        runValidators: true,
      });
      if (!product)
        return res
          .status(404)
          .json({ message: "Product not found or unauthorized" });
      res.json({ message: "Product updated", product });
    } catch (error) {
      res.status(500).json({ message: "Failed to update product" });
    }
  },
);

// PERMANENT DELETE for supplier
router.delete(
  "/:id",
  authenticate,
  authorize("supplier", "admin"),
  async (req, res) => {
    try {
      let query = { _id: req.params.id };
      if (req.user.role === "supplier") query.supplier = req.user._id;
      const product = await Product.findOneAndDelete(query);
      if (!product)
        return res
          .status(404)
          .json({ message: "Product not found or unauthorized" });
      res.json({ message: "Product permanently deleted from everywhere" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete product" });
    }
  },
);

router.post("/:id/review", authenticate, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    if (!rating || !comment || comment.trim().length < 3)
      return res.status(400).json({ message: "Rating and comment required" });
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    if (
      product.reviews.some((r) => r.user.toString() === req.user._id.toString())
    ) {
      return res.status(400).json({ message: "Already reviewed" });
    }
    product.reviews.push({
      user: req.user._id,
      userName: req.user.fullName,
      rating: Number(rating),
      comment: comment.trim(),
    });
    const total = product.reviews.reduce((s, r) => s + r.rating, 0);
    product.ratings.average =
      Math.round((total / product.reviews.length) * 10) / 10;
    product.ratings.count = product.reviews.length;
    await product.save();
    res.json({ message: "Review added", product });
  } catch (error) {
    res.status(500).json({ message: "Failed to add review" });
  }
});

module.exports = router;
