const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { authenticate, JWT_SECRET } = require("../middleware/auth");

router.post("/register", async (req, res) => {
  try {
    let {
      fullName,
      email,
      password,
      phone,
      role,
      address,
      companyName,
      gstNumber,
      farmSize,
      cropTypes,
    } = req.body;
    if (!fullName || !email || !password || !phone) {
      return res
        .status(400)
        .json({ message: "All required fields must be filled" });
    }
    if (password.length < 6)
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    if (role === "admin")
      return res.status(403).json({ message: "Cannot register as admin" });

    const exists = await User.findOne({ email: email.toLowerCase().trim() });
    if (exists)
      return res.status(400).json({ message: "Email already registered" });

    const user = new User({
      fullName: fullName.trim(),
      email: email.toLowerCase().trim(),
      password,
      phone: phone.trim(),
      role: ["customer", "supplier"].includes(role) ? role : "customer",
      address: address || {},
      companyName: companyName || "",
      gstNumber: gstNumber || "",
      farmSize: farmSize || "",
      cropTypes: cropTypes || "",
    });
    await user.save();

    const token = jwt.sign({ userId: user._id, role: user.role }, JWT_SECRET, {
      expiresIn: "7d",
    });
    res.status(201).json({
      message: "Registration successful",
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        address: user.address,
        companyName: user.companyName,
        farmSize: user.farmSize,
        cropTypes: user.cropTypes,
      },
    });
  } catch (error) {
    if (error.code === 11000)
      return res.status(400).json({ message: "Email already registered" });
    res.status(500).json({ message: "Registration failed" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: "Email and password required" });

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user)
      return res.status(401).json({ message: "Invalid email or password" });
    if (!user.isActive)
      return res
        .status(403)
        .json({ message: "Account deactivated. Contact support." });

    const isMatch = await user.comparePassword(password);
    if (!isMatch)
      return res.status(401).json({ message: "Invalid email or password" });

    const token = jwt.sign({ userId: user._id, role: user.role }, JWT_SECRET, {
      expiresIn: "7d",
    });
    res.json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        address: user.address,
        companyName: user.companyName,
        farmSize: user.farmSize,
        cropTypes: user.cropTypes,
        profileImage: user.profileImage,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Login failed" });
  }
});

router.get("/profile", authenticate, (req, res) => {
  res.json({ user: req.user });
});

router.put("/profile", authenticate, async (req, res) => {
  try {
    const allowed = [
      "fullName",
      "phone",
      "address",
      "farmSize",
      "cropTypes",
      "companyName",
      "gstNumber",
      "profileImage",
    ];
    const updates = {};
    allowed.forEach((f) => {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    });
    updates.updatedAt = Date.now();
    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    }).select("-password");
    res.json({ message: "Profile updated", user });
  } catch (error) {
    res.status(500).json({ message: "Failed to update profile" });
  }
});

module.exports = router;
