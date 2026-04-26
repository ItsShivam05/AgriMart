const express = require("express");
const router = express.Router();
const Order = require("../models/Order");
const Product = require("../models/Product");
const { authenticate, authorize } = require("../middleware/auth");

const VALID_TRANSITIONS = {
  placed: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

router.get(
  "/dashboard",
  authenticate,
  authorize("supplier"),
  async (req, res) => {
    try {
      const products = await Product.find({ supplier: req.user._id });
      const orders = await Order.find({ "items.supplier": req.user._id });
      let totalRevenue = 0;
      orders.forEach((order) => {
        if (order.orderStatus !== "cancelled") {
          order.items.forEach((item) => {
            if (
              item.supplier &&
              item.supplier.toString() === req.user._id.toString()
            ) {
              totalRevenue += (item.price || 0) * (item.quantity || 0);
            }
          });
        }
      });
      res.json({
        stats: {
          totalProducts: products.length,
          totalOrders: orders.length,
          pendingOrders: orders.filter((o) =>
            ["placed", "confirmed", "processing"].includes(o.orderStatus),
          ).length,
          completedOrders: orders.filter((o) => o.orderStatus === "delivered")
            .length,
          cancelledOrders: orders.filter((o) => o.orderStatus === "cancelled")
            .length,
          totalRevenue,
          lowStock: products.filter((p) => p.stock > 0 && p.stock < 10).length,
          outOfStock: products.filter((p) => p.stock === 0).length,
        },
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to load dashboard" });
    }
  },
);

router.get("/orders", authenticate, authorize("supplier"), async (req, res) => {
  try {
    const orders = await Order.find({ "items.supplier": req.user._id })
      .populate("customer", "fullName email phone address farmSize cropTypes")
      .sort({ createdAt: -1 });
    const supplierOrders = orders.map((order) => {
      const myItems = order.items.filter(
        (i) => i.supplier && i.supplier.toString() === req.user._id.toString(),
      );
      let myRevenue = 0;
      myItems.forEach((i) => {
        myRevenue += (i.price || 0) * (i.quantity || 0);
      });
      return {
        _id: order._id,
        orderNumber: order.orderNumber,
        customer: order.customer,
        customerDetails: order.customerDetails,
        shippingAddress: order.shippingAddress,
        items: myItems,
        orderStatus: order.orderStatus,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        myRevenue,
        notes: order.notes,
        createdAt: order.createdAt,
        estimatedDelivery: order.estimatedDelivery,
      };
    });
    res.json({ orders: supplierOrders });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch orders" });
  }
});

// Supplier products - show all including out of stock
router.get(
  "/products",
  authenticate,
  authorize("supplier"),
  async (req, res) => {
    try {
      const products = await Product.find({ supplier: req.user._id }).sort({
        createdAt: -1,
      });
      res.json({ products });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch products" });
    }
  },
);

router.put(
  "/orders/:id/status",
  authenticate,
  authorize("supplier"),
  async (req, res) => {
    try {
      const { status } = req.body;
      const order = await Order.findById(req.params.id);
      if (!order) return res.status(404).json({ message: "Order not found" });
      const allowed = VALID_TRANSITIONS[order.orderStatus] || [];
      if (!allowed.includes(status)) {
        return res.status(400).json({
          message: `Cannot change from "${order.orderStatus}" to "${status}". Allowed: ${allowed.join(", ") || "none"}`,
        });
      }
      if (status === "cancelled") {
        for (const item of order.items) {
          if (
            item.supplier &&
            item.supplier.toString() === req.user._id.toString()
          ) {
            await Product.findByIdAndUpdate(item.product, {
              $inc: { stock: item.quantity, soldCount: -item.quantity },
            });
          }
        }
        order.cancelledAt = Date.now();
        order.cancelReason = "Cancelled by supplier";
      }
      if (status === "delivered") {
        order.deliveredAt = Date.now();
        order.paymentStatus = "paid";
      }
      order.orderStatus = status;
      order.updatedAt = Date.now();
      await order.save();
      res.json({ message: "Status updated", order });
    } catch (error) {
      res.status(500).json({ message: "Failed to update status" });
    }
  },
);

module.exports = router;
