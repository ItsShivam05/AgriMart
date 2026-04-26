const express = require("express");
const router = express.Router();
const ContactMessage = require("../models/ContactMessage");

router.post("/", async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body;
    if (!name || !email || !message) {
      return res
        .status(400)
        .json({ message: "Name, email and message are required" });
    }
    if (message.trim().length < 10) {
      return res
        .status(400)
        .json({ message: "Message must be at least 10 characters" });
    }
    const msg = new ContactMessage({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: (phone || "").trim(),
      subject: (subject || "General Inquiry").trim(),
      message: message.trim(),
    });
    await msg.save();
    res
      .status(201)
      .json({
        message: "Message sent successfully! We will get back to you soon.",
      });
  } catch (error) {
    res.status(500).json({ message: "Failed to send message" });
  }
});

module.exports = router;
