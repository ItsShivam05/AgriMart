const express = require("express");
const router = express.Router();
const User = require("../models/User");
const Product = require("../models/Product");
const Order = require("../models/Order");
const ContactMessage = require("../models/ContactMessage");
const { authenticate, authorize } = require("../middleware/auth");

const VALID_TRANSITIONS = {
  placed: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

router.get("/dashboard", authenticate, authorize("admin"), async (req, res) => {
  try {
    const [
      totalUsers,
      totalCustomers,
      totalSuppliers,
      totalProducts,
      totalOrders,
      orders,
      unreadMessages,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "customer" }),
      User.countDocuments({ role: "supplier" }),
      Product.countDocuments(),
      Order.countDocuments(),
      Order.find().select("totalAmount orderStatus"),
      ContactMessage.countDocuments({ isRead: false, isArchived: false }),
    ]);
    const totalRevenue = orders
      .filter((o) => o.orderStatus !== "cancelled")
      .reduce((s, o) => s + o.totalAmount, 0);
    res.json({
      stats: {
        totalUsers,
        totalCustomers,
        totalSuppliers,
        totalProducts,
        totalOrders,
        totalRevenue,
        pendingOrders: orders.filter((o) =>
          ["placed", "confirmed", "processing"].includes(o.orderStatus),
        ).length,
        deliveredOrders: orders.filter((o) => o.orderStatus === "delivered")
          .length,
        cancelledOrders: orders.filter((o) => o.orderStatus === "cancelled")
          .length,
        unreadMessages,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to load dashboard" });
  }
});

router.get("/users", authenticate, authorize("admin"), async (req, res) => {
  try {
    const { role, search } = req.query;
    let query = {};
    if (role) query.role = role;
    if (search) {
      query.$or = [
        { fullName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }
    const users = await User.find(query)
      .select("-password")
      .sort({ createdAt: -1 });
    res.json({ users });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch users" });
  }
});

router.get("/orders", authenticate, authorize("admin"), async (req, res) => {
  try {
    const { status } = req.query;
    let query = {};
    if (status) query.orderStatus = status;
    const orders = await Order.find(query)
      .populate("customer", "fullName email phone address farmSize cropTypes")
      .populate("items.product", "name images price category")
      .populate("items.supplier", "fullName companyName email phone")
      .sort({ createdAt: -1 });
    res.json({ orders });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch orders" });
  }
});

// Show ALL products including inactive for admin
router.get("/products", authenticate, authorize("admin"), async (req, res) => {
  try {
    const products = await Product.find()
      .populate("supplier", "fullName companyName")
      .sort({ createdAt: -1 });
    res.json({ products });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch products" });
  }
});

router.put(
  "/products/:id",
  authenticate,
  authorize("admin"),
  async (req, res) => {
    try {
      const updates = { ...req.body };
      delete updates._id;
      delete updates.supplier;
      updates.updatedAt = Date.now();
      const product = await Product.findByIdAndUpdate(req.params.id, updates, {
        new: true,
        runValidators: true,
      });
      if (!product)
        return res.status(404).json({ message: "Product not found" });
      res.json({ message: "Product updated", product });
    } catch (error) {
      res.status(500).json({ message: "Failed to update product" });
    }
  },
);

// PERMANENT DELETE - removes from database completely
router.delete(
  "/products/:id",
  authenticate,
  authorize("admin"),
  async (req, res) => {
    try {
      const product = await Product.findByIdAndDelete(req.params.id);
      if (!product)
        return res.status(404).json({ message: "Product not found" });
      res.json({ message: "Product permanently deleted from everywhere" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete product" });
    }
  },
);

router.put(
  "/users/:id/toggle",
  authenticate,
  authorize("admin"),
  async (req, res) => {
    try {
      const user = await User.findById(req.params.id);
      if (!user) return res.status(404).json({ message: "User not found" });
      if (user.role === "admin")
        return res.status(403).json({ message: "Cannot deactivate admin" });
      user.isActive = !user.isActive;
      await user.save();
      res.json({
        message: `User ${user.isActive ? "activated" : "deactivated"}`,
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to update user" });
    }
  },
);

router.put(
  "/orders/:id/status",
  authenticate,
  authorize("admin"),
  async (req, res) => {
    try {
      const { status } = req.body;
      const order = await Order.findById(req.params.id);
      if (!order) return res.status(404).json({ message: "Order not found" });
      const allowed = VALID_TRANSITIONS[order.orderStatus] || [];
      if (!allowed.includes(status)) {
        return res
          .status(400)
          .json({
            message: `Cannot change from "${order.orderStatus}" to "${status}". Allowed: ${allowed.join(", ") || "none (final status)"}`,
          });
      }
      if (status === "cancelled") {
        for (const item of order.items) {
          await Product.findByIdAndUpdate(item.product, {
            $inc: { stock: item.quantity, soldCount: -item.quantity },
          });
        }
        order.cancelledAt = Date.now();
        order.cancelReason = "Cancelled by admin";
      }
      if (status === "delivered") {
        order.deliveredAt = Date.now();
        order.paymentStatus = "paid";
      }
      order.orderStatus = status;
      order.updatedAt = Date.now();
      await order.save();
      res.json({ message: "Order updated", order });
    } catch (error) {
      res.status(500).json({ message: "Failed to update order" });
    }
  },
);

router.get("/messages", authenticate, authorize("admin"), async (req, res) => {
  try {
    const messages = await ContactMessage.find({ isArchived: false }).sort({
      createdAt: -1,
    });
    res.json({ messages });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch messages" });
  }
});

router.put(
  "/messages/:id/read",
  authenticate,
  authorize("admin"),
  async (req, res) => {
    try {
      await ContactMessage.findByIdAndUpdate(req.params.id, { isRead: true });
      res.json({ message: "Marked as read" });
    } catch (error) {
      res.status(500).json({ message: "Failed" });
    }
  },
);

router.delete(
  "/messages/:id",
  authenticate,
  authorize("admin"),
  async (req, res) => {
    try {
      await ContactMessage.findByIdAndDelete(req.params.id);
      res.json({ message: "Deleted" });
    } catch (error) {
      res.status(500).json({ message: "Failed" });
    }
  },
);

module.exports = router;
