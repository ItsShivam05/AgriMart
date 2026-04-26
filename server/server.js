// // server/server.js
// const express = require("express");
// const mongoose = require("mongoose");
// const cors = require("cors");
// const path = require("path");
// const helmet = require("helmet");
// const rateLimit = require("express-rate-limit");

// const authRoutes = require("./routes/auth");
// const productRoutes = require("./routes/products");
// const orderRoutes = require("./routes/orders");
// const adminRoutes = require("./routes/admin");
// const supplierRoutes = require("./routes/supplier");
// const uploadRoutes = require("./routes/upload");
// const contactRoutes = require("./routes/contact");

// const Product = require("./models/Product");
// const User = require("./models/User");

// const app = express();
// const PORT = process.env.PORT || 3000;
// const MONGO_URI =
//   process.env.MONGO_URI || "mongodb://localhost:27017/agri_marketplace";

// app.use(
//   helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }),
// );
// app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 300 }));
// app.use(cors());
// app.use(express.json({ limit: "10mb" }));
// app.use(express.urlencoded({ extended: true }));
// app.use(express.static(path.join(__dirname, "../public")));
// app.use("/uploads", express.static(path.join(__dirname, "../public/uploads")));

// app.use("/api/auth", authRoutes);
// app.use("/api/products", productRoutes);
// app.use("/api/orders", orderRoutes);
// app.use("/api/admin", adminRoutes);
// app.use("/api/supplier", supplierRoutes);
// app.use("/api/upload", uploadRoutes);
// app.use("/api/contact", contactRoutes);

// app.use("/api/*", (req, res) =>
//   res.status(404).json({ message: "API endpoint not found" }),
// );
// app.get("*", (req, res) =>
//   res.sendFile(path.join(__dirname, "../public/index.html")),
// );

// app.use((err, req, res, next) => {
//   console.error("Error:", err.message);
//   res.status(500).json({ message: "Server error" });
// });

// async function seedData() {
//   try {
//     if ((await Product.countDocuments()) > 0) return;
//     let admin = await User.findOne({ email: "admin@agrimart.com" });
//     if (!admin)
//       admin = await User.create({
//         fullName: "Admin AgriMart",
//         email: "admin@agrimart.com",
//         password: "admin123",
//         phone: "9999999999",
//         role: "admin",
//         address: {
//           street: "HQ Road",
//           city: "Delhi",
//           state: "Delhi",
//           pincode: "110001",
//         },
//       });
//     let supplier = await User.findOne({ email: "supplier@agrimart.com" });
//     if (!supplier)
//       supplier = await User.create({
//         fullName: "Green Seeds Pvt Ltd",
//         email: "supplier@agrimart.com",
//         password: "supplier123",
//         phone: "8888888888",
//         role: "supplier",
//         companyName: "Green Seeds Pvt Ltd",
//         gstNumber: "GST12345678",
//         address: {
//           street: "Industrial Area",
//           city: "Pune",
//           state: "Maharashtra",
//           pincode: "411001",
//         },
//       });
//     if (!(await User.findOne({ email: "farmer@agrimart.com" })))
//       await User.create({
//         fullName: "Ramesh Kumar",
//         email: "farmer@agrimart.com",
//         password: "farmer123",
//         phone: "7777777777",
//         role: "customer",
//         farmSize: "5 acres",
//         cropTypes: "Wheat, Rice",
//         address: {
//           street: "Village Road",
//           city: "Jaipur",
//           state: "Rajasthan",
//           pincode: "302001",
//         },
//       });

//     await Product.insertMany([
//       {
//         name: "Hybrid Tomato Seeds (100 pcs)",
//         description:
//           "High-yield hybrid tomato seeds. Disease resistant, 95% germination rate.",
//         price: 250,
//         originalPrice: 350,
//         category: "seeds",
//         brand: "Green Seeds",
//         stock: 500,
//         weight: "50g",
//         images: ["https://m.media-amazon.com/images/I/71kXmY5TsYL.jpg"],
//         supplier: supplier._id,
//         ratings: { average: 4.5, count: 120 },
//         tags: ["tomato", "hybrid"],
//         isFeatured: true,
//       },
//       {
//         name: "Premium Wheat Seeds (5 kg)",
//         description:
//           "HD-2967 variety wheat seeds. Yield 45-50 quintals/hectare.",
//         price: 450,
//         originalPrice: 550,
//         category: "seeds",
//         brand: "AgriPro",
//         stock: 300,
//         weight: "5kg",
//         images: [
//           "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400",
//         ],
//         supplier: supplier._id,
//         ratings: { average: 4.3, count: 85 },
//         tags: ["wheat", "grain"],
//         isFeatured: true,
//       },
//       {
//         name: "Stainless Steel Hand Trowel",
//         description:
//           "Heavy-duty hand trowel with ergonomic grip for transplanting and digging.",
//         price: 350,
//         originalPrice: 450,
//         category: "tools",
//         brand: "FarmPro",
//         stock: 200,
//         weight: "300g",
//         images: [
//           "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=400",
//         ],
//         supplier: supplier._id,
//         ratings: { average: 4.7, count: 200 },
//         tags: ["trowel", "gardening"],
//         isFeatured: true,
//       },
//       {
//         name: "NPK Fertilizer 19:19:19 (5 kg)",
//         description:
//           "Balanced NPK fertilizer for all crops. Water soluble formula.",
//         price: 680,
//         originalPrice: 800,
//         category: "fertilizers",
//         brand: "NutriGrow",
//         stock: 150,
//         weight: "5kg",
//         images: [
//           "https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=400",
//         ],
//         supplier: supplier._id,
//         ratings: { average: 4.4, count: 95 },
//         tags: ["npk", "fertilizer"],
//         isFeatured: true,
//       },
//       {
//         name: "Neem Oil Pesticide (1L)",
//         description: "Organic neem oil pesticide. Safe for organic farming.",
//         price: 320,
//         originalPrice: 400,
//         category: "pesticides",
//         brand: "NeemGuard",
//         stock: 250,
//         weight: "1L",
//         images: [
//           "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=400",
//         ],
//         supplier: supplier._id,
//         ratings: { average: 4.2, count: 75 },
//         tags: ["neem", "organic"],
//         isFeatured: false,
//       },
//       {
//         name: "Drip Irrigation Kit (100 sqft)",
//         description:
//           "Complete drip kit with pipes, drippers and filters. Saves 60% water.",
//         price: 1500,
//         originalPrice: 2000,
//         category: "irrigation",
//         brand: "AquaFarm",
//         stock: 80,
//         weight: "3kg",
//         images: [
//           "https://images.unsplash.com/photo-1563514227147-6d2ff665a6a0?w=400",
//         ],
//         supplier: supplier._id,
//         ratings: { average: 4.6, count: 60 },
//         tags: ["drip", "irrigation"],
//         isFeatured: true,
//       },
//       {
//         name: "Garden Pruning Shears",
//         description: "Professional bypass shears with SK5 steel blades.",
//         price: 550,
//         originalPrice: 700,
//         category: "tools",
//         brand: "SharpCut",
//         stock: 0,
//         weight: "250g",
//         images: [
//           "https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?w=400",
//         ],
//         supplier: supplier._id,
//         ratings: { average: 4.5, count: 110 },
//         tags: ["pruning"],
//         isFeatured: false,
//       },
//       {
//         name: "Rice Paddy Seeds IR-64 (10 kg)",
//         description:
//           "Premium IR-64 seeds. High yielding 55-60 quintals/hectare.",
//         price: 850,
//         originalPrice: 1000,
//         category: "seeds",
//         brand: "PaddyKing",
//         stock: 200,
//         weight: "10kg",
//         images: [
//           "https://images.unsplash.com/photo-1536304993881-460c692c651d?w=400",
//         ],
//         supplier: supplier._id,
//         ratings: { average: 4.1, count: 65 },
//         tags: ["rice", "paddy"],
//         isFeatured: false,
//       },
//       {
//         name: "Heavy Duty Garden Spade",
//         description: "Forged carbon steel spade with hardwood handle.",
//         price: 750,
//         originalPrice: 950,
//         category: "tools",
//         brand: "IronForge",
//         stock: 120,
//         weight: "1.8kg",
//         images: [
//           "https://images.unsplash.com/photo-1617576683096-00fc8eecb3af?w=400",
//         ],
//         supplier: supplier._id,
//         ratings: { average: 4.8, count: 145 },
//         tags: ["spade"],
//         isFeatured: true,
//       },
//       {
//         name: "Vermicompost Organic (10 kg)",
//         description: "100% natural vermicompost. Improves soil structure.",
//         price: 400,
//         originalPrice: 500,
//         category: "fertilizers",
//         brand: "EarthRich",
//         stock: 300,
//         weight: "10kg",
//         images: [
//           "https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=400",
//         ],
//         supplier: supplier._id,
//         ratings: { average: 4.6, count: 180 },
//         tags: ["vermicompost"],
//         isFeatured: true,
//       },
//       {
//         name: "Knapsack Sprayer 16L",
//         description: "Manual sprayer 16L capacity. Adjustable brass nozzle.",
//         price: 1200,
//         originalPrice: 1500,
//         category: "equipment",
//         brand: "SprayMax",
//         stock: 90,
//         weight: "3.5kg",
//         images: [
//           "https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?w=400",
//         ],
//         supplier: supplier._id,
//         ratings: { average: 4.3, count: 70 },
//         tags: ["sprayer"],
//         isFeatured: false,
//       },
//       {
//         name: "Sunflower Seeds Premium (1 kg)",
//         description: "High oil content sunflower seeds. 90%+ germination rate.",
//         price: 180,
//         originalPrice: 250,
//         category: "seeds",
//         brand: "SunGrow",
//         stock: 400,
//         weight: "1kg",
//         images: [
//           "https://images.unsplash.com/photo-1597848212624-a19eb35e2651?w=400",
//         ],
//         supplier: supplier._id,
//         ratings: { average: 4.0, count: 55 },
//         tags: ["sunflower"],
//         isFeatured: false,
//       },
//     ]);
//     console.log("✅ Seed data inserted");
//   } catch (e) {
//     console.log("Seed error:", e.message);
//   }
// }

// mongoose
//   .connect(MONGO_URI)
//   .then(async () => {
//     console.log("✅ MongoDB connected");
//     await seedData();
//     app.listen(PORT, () => console.log(`🚀 http://localhost:${PORT}`));
//   })
//   .catch((e) => {
//     console.error("❌ MongoDB error:", e.message);
//     process.exit(1);
//   });


// server/server.js
require('dotenv').config({ path: __dirname + '/.env' });

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const adminRoutes = require('./routes/admin');
const supplierRoutes = require('./routes/supplier');
const contactRoutes = require('./routes/contact');

const Product = require('./models/Product');
const User = require('./models/User');

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Check required env variables
if (!MONGO_URI) {
  console.error('MONGO_URI not defined in .env');
  process.exit(1);
}

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET not defined in .env');
  process.exit(1);
}

// ===== SECURITY =====
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));

// Rate limiting
app.use('/api/', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: { message: 'Too many requests, try again later' }
}));

app.use('/api/auth/login', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { message: 'Too many login attempts' }
}));

// ===== CORS =====
// Since frontend and backend are SAME project
// CORS is only needed for local development
app.use(cors({
  origin: function(origin, callback) {
    // Allow requests with no origin
    // (same origin requests, mobile apps, curl)
    if (!origin) return callback(null, true);

    // In production - same server serves both
    // frontend and backend so no CORS issues
    if (NODE_ENV === 'production') return callback(null, true);

    // In development - allow localhost
    const allowedDev = [
      'http://localhost:3000',
      'http://localhost:5000',
      'http://127.0.0.1:3000'
    ];
    if (allowedDev.includes(origin)) return callback(null, true);

    return callback(null, true); // allow all for simplicity
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// ===== MIDDLEWARE =====
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve frontend static files
app.use(express.static(path.join(__dirname, '../public')));

// ===== API ROUTES =====
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/supplier', supplierRoutes);
app.use('/api/contact', contactRoutes);

// ===== HEALTH CHECK =====
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    environment: NODE_ENV,
    timestamp: new Date().toISOString()
  });
});

// ===== 404 API =====
app.use('/api/*', (req, res) => {
  res.status(404).json({ message: 'API endpoint not found' });
});

// ===== SERVE FRONTEND FOR ALL OTHER ROUTES =====
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// ===== ERROR HANDLER =====
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(err.status || 500).json({
    message: NODE_ENV === 'production'
      ? 'Server error'
      : err.message
  });
});

// ===== SEED DATA =====
async function seedData() {
  try {
    if (await Product.countDocuments() > 0) return;

    let admin = await User.findOne({ email: 'admin@agrimart.com' });
    if (!admin) {
      admin = await User.create({
        fullName: 'Admin AgriMart',
        email: 'admin@agrimart.com',
        password: 'admin123',
        phone: '9999999999',
        role: 'admin',
        address: {
          street: 'HQ Road', city: 'Delhi',
          state: 'Delhi', pincode: '110001'
        }
      });
    }

    let supplier = await User.findOne({ email: 'supplier@agrimart.com' });
    if (!supplier) {
      supplier = await User.create({
        fullName: 'Green Seeds Pvt Ltd',
        email: 'supplier@agrimart.com',
        password: 'supplier123',
        phone: '8888888888',
        role: 'supplier',
        companyName: 'Green Seeds Pvt Ltd',
        gstNumber: 'GST12345678',
        address: {
          street: 'Industrial Area', city: 'Pune',
          state: 'Maharashtra', pincode: '411001'
        }
      });
    }

    if (!await User.findOne({ email: 'farmer@agrimart.com' })) {
      await User.create({
        fullName: 'Ramesh Kumar',
        email: 'farmer@agrimart.com',
        password: 'farmer123',
        phone: '7777777777',
        role: 'customer',
        farmSize: '5 acres',
        cropTypes: 'Wheat, Rice',
        address: {
          street: 'Village Road', city: 'Jaipur',
          state: 'Rajasthan', pincode: '302001'
        }
      });
    }

    await Product.insertMany([
      { name: 'Hybrid Tomato Seeds (100 pcs)', description: 'High-yield hybrid tomato seeds. Disease resistant, 95% germination rate.', price: 250, originalPrice: 350, category: 'seeds', brand: 'Green Seeds', stock: 500, weight: '50g', images: ['https://images.unsplash.com/photo-1592921870789-04563d55041c?w=400'], supplier: supplier._id, ratings: { average: 4.5, count: 120 }, tags: ['tomato', 'hybrid'], isFeatured: true },
      { name: 'Premium Wheat Seeds (5 kg)', description: 'HD-2967 variety. Yield 45-50 quintals/hectare.', price: 450, originalPrice: 550, category: 'seeds', brand: 'AgriPro', stock: 300, weight: '5kg', images: ['https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400'], supplier: supplier._id, ratings: { average: 4.3, count: 85 }, tags: ['wheat'], isFeatured: true },
      { name: 'Stainless Steel Hand Trowel', description: 'Heavy-duty trowel with ergonomic grip.', price: 350, originalPrice: 450, category: 'tools', brand: 'FarmPro', stock: 200, weight: '300g', images: ['https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=400'], supplier: supplier._id, ratings: { average: 4.7, count: 200 }, tags: ['trowel'], isFeatured: true },
      { name: 'NPK Fertilizer 19:19:19 (5 kg)', description: 'Balanced NPK fertilizer for all crops.', price: 680, originalPrice: 800, category: 'fertilizers', brand: 'NutriGrow', stock: 150, weight: '5kg', images: ['https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=400'], supplier: supplier._id, ratings: { average: 4.4, count: 95 }, tags: ['npk'], isFeatured: true },
      { name: 'Neem Oil Pesticide (1L)', description: 'Organic neem oil pesticide.', price: 320, originalPrice: 400, category: 'pesticides', brand: 'NeemGuard', stock: 250, weight: '1L', images: ['https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=400'], supplier: supplier._id, ratings: { average: 4.2, count: 75 }, tags: ['neem'], isFeatured: false },
      { name: 'Drip Irrigation Kit', description: 'Complete drip kit. Saves 60% water.', price: 1500, originalPrice: 2000, category: 'irrigation', brand: 'AquaFarm', stock: 80, weight: '3kg', images: ['https://images.unsplash.com/photo-1563514227147-6d2ff665a6a0?w=400'], supplier: supplier._id, ratings: { average: 4.6, count: 60 }, tags: ['drip'], isFeatured: true },
      { name: 'Heavy Duty Garden Spade', description: 'Forged carbon steel spade.', price: 750, originalPrice: 950, category: 'tools', brand: 'IronForge', stock: 120, weight: '1.8kg', images: ['https://images.unsplash.com/photo-1617576683096-00fc8eecb3af?w=400'], supplier: supplier._id, ratings: { average: 4.8, count: 145 }, tags: ['spade'], isFeatured: true },
      { name: 'Vermicompost Organic (10 kg)', description: '100% natural vermicompost.', price: 400, originalPrice: 500, category: 'fertilizers', brand: 'EarthRich', stock: 300, weight: '10kg', images: ['https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=400'], supplier: supplier._id, ratings: { average: 4.6, count: 180 }, tags: ['organic'], isFeatured: true },
      { name: 'Knapsack Sprayer 16L', description: 'Manual sprayer 16L.', price: 1200, originalPrice: 1500, category: 'equipment', brand: 'SprayMax', stock: 90, weight: '3.5kg', images: ['https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?w=400'], supplier: supplier._id, ratings: { average: 4.3, count: 70 }, tags: ['sprayer'], isFeatured: false },
      { name: 'Rice Paddy Seeds IR-64 (10 kg)', description: 'Premium IR-64 rice seeds.', price: 850, originalPrice: 1000, category: 'seeds', brand: 'PaddyKing', stock: 200, weight: '10kg', images: ['https://images.unsplash.com/photo-1536304993881-460c692c651d?w=400'], supplier: supplier._id, ratings: { average: 4.1, count: 65 }, tags: ['rice'], isFeatured: false },
      { name: 'Garden Pruning Shears', description: 'Professional bypass shears.', price: 550, originalPrice: 700, category: 'tools', brand: 'SharpCut', stock: 180, weight: '250g', images: ['https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?w=400'], supplier: supplier._id, ratings: { average: 4.5, count: 110 }, tags: ['pruning'], isFeatured: false },
      { name: 'Sunflower Seeds (1 kg)', description: 'High oil content sunflower seeds.', price: 180, originalPrice: 250, category: 'seeds', brand: 'SunGrow', stock: 400, weight: '1kg', images: ['https://images.unsplash.com/photo-1597848212624-a19eb35e2651?w=400'], supplier: supplier._id, ratings: { average: 4.0, count: 55 }, tags: ['sunflower'], isFeatured: false }
    ]);

    console.log('✅ Seed data inserted');
  } catch (e) {
    console.log('Seed error:', e.message);
  }
}

// ===== CONNECT MONGODB =====
mongoose.connect(MONGO_URI, {
  serverSelectionTimeoutMS: 10000,
  socketTimeoutMS: 45000
})
.then(async () => {
  console.log('✅ MongoDB Connected');
  await seedData();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`🌍 Environment: ${NODE_ENV}`);
  });
})
.catch(err => {
  console.error('❌ MongoDB failed:', err.message);
  process.exit(1);
});

process.on('unhandledRejection', (err) => {
  console.error('Unhandled:', err.message);
});