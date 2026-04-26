const express = require("express");
const router = express.Router();
const Order = require("../models/Order");
const Product = require("../models/Product");
const User = require("../models/User");
const { authenticate } = require("../middleware/auth");

function genOrderNum() {
  return (
    "AGR-" +
    Date.now().toString(36).toUpperCase() +
    "-" +
    Math.random().toString(36).substring(2, 6).toUpperCase()
  );
}

// Valid status transitions
const VALID_TRANSITIONS = {
  placed: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

router.post("/", authenticate, async (req, res) => {
  try {
    const { items, shippingAddress, paymentMethod, notes } = req.body;
    if (paymentMethod && paymentMethod !== "cod") {
      return res
        .status(400)
        .json({ message: "Only Cash on Delivery is available right now." });
    }
    if (!items || !items.length)
      return res.status(400).json({ message: "Cart is empty" });
    const { fullName, phone, street, city, state, pincode } =
      shippingAddress || {};
    if (!fullName || !phone || !street || !city || !state || !pincode) {
      return res
        .status(400)
        .json({ message: "Complete shipping address required" });
    }

    let subtotal = 0;
    const orderItems = [];

    for (const item of items) {
      if (!item.productId || !item.quantity || item.quantity < 1) {
        return res.status(400).json({ message: "Invalid item data" });
      }
      const product = await Product.findById(item.productId);
      if (!product || !product.isActive)
        return res
          .status(404)
          .json({
            message: `Product "${item.productId}" not found or unavailable`,
          });
      if (product.stock <= 0)
        return res
          .status(400)
          .json({ message: `"${product.name}" is out of stock` });
      if (product.stock < item.quantity) {
        return res
          .status(400)
          .json({
            message: `Only ${product.stock} units of "${product.name}" available. You requested ${item.quantity}.`,
          });
      }
      orderItems.push({
        product: product._id,
        productName: product.name,
        productImage: product.images[0] || "",
        quantity: item.quantity,
        price: product.price,
        supplier: product.supplier,
      });
      subtotal += product.price * item.quantity;
    }

    // Deduct stock
    for (const item of items) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: { stock: -item.quantity, soldCount: item.quantity },
      });
    }

    const shippingCharge = subtotal >= 500 ? 0 : 50;
    const customer = await User.findById(req.user._id);

    const order = new Order({
      orderNumber: genOrderNum(),
      customer: req.user._id,
      customerDetails: {
        fullName: customer.fullName,
        email: customer.email,
        phone: customer.phone,
        address: customer.address,
      },
      items: orderItems,
      subtotal,
      totalAmount: subtotal + shippingCharge,
      shippingCharge,
      paymentMethod: "cod",
      paymentStatus: "pending",
      orderStatus: "placed",
      shippingAddress,
      notes: (notes || "").substring(0, 500),
      estimatedDelivery: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });
    await order.save();

    res.status(201).json({ message: "Order placed successfully!", order });
  } catch (error) {
    res.status(500).json({ message: "Failed to place order" });
  }
});

router.get("/my-orders", authenticate, async (req, res) => {
  try {
    const orders = await Order.find({ customer: req.user._id }).sort({
      createdAt: -1,
    });
    res.json({ orders });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch orders" });
  }
});

router.get("/:id", authenticate, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("customer", "fullName email phone address farmSize cropTypes")
      .populate("items.product", "name images price category")
      .populate("items.supplier", "fullName companyName email phone");
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (
      req.user.role === "customer" &&
      order.customer._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: "Access denied" });
    }
    res.json({ order });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch order" });
  }
});

router.put("/:id/cancel", authenticate, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (
      req.user.role === "customer" &&
      order.customer.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: "Access denied" });
    }
    // Customer can only cancel if placed or confirmed
    if (
      req.user.role === "customer" &&
      !["placed", "confirmed"].includes(order.orderStatus)
    ) {
      return res
        .status(400)
        .json({
          message: `Cannot cancel order. Current status: ${order.orderStatus}. Contact support if needed.`,
        });
    }
    if (["delivered", "cancelled"].includes(order.orderStatus)) {
      return res
        .status(400)
        .json({
          message: `Order already ${order.orderStatus}. No changes allowed.`,
        });
    }

    // Restore stock
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity, soldCount: -item.quantity },
      });
    }
    order.orderStatus = "cancelled";
    order.cancelledAt = Date.now();
    order.cancelReason = req.body.reason || "Cancelled by customer";
    order.updatedAt = Date.now();
    await order.save();
    res.json({ message: "Order cancelled", order });
  } catch (error) {
    res.status(500).json({ message: "Failed to cancel order" });
  }
});

module.exports = router;
