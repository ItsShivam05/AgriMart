# 🌿 AgriMart - Seeds & Tools Marketplace

**AgriMart** is a modern, full-stack e-commerce platform dedicated to the agricultural sector. It provides a digital bridge between farmers and suppliers, offering a seamless experience for buying and selling seeds, tools, fertilizers, and irrigation equipment.

---

## 🚀 Key Features

*   **🛒 Shopping Experience:** A responsive SPA (Single Page Application) with a dynamic shopping cart, product categories, and real-time search.
*   **👥 Role-Based Access:** Specialized dashboards for **Farmers** (Customers), **Suppliers**, and **Administrators**.
*   **📦 Inventory Management:** Suppliers can easily add, update, or remove products they list on the platform.
*   **⭐ Community Trust:** Integrated product review and rating system to help farmers make informed decisions.
*   **🛡️ Secure Platform:** Protected by JWT authentication, password hashing (Bcrypt), and industry-standard security headers (Helmet).
*   **🌱 Auto-Seeding:** Automatic database population with sample agricultural data for quick development and testing.

---

## 🛠️ Tech Stack

*   **Frontend:** Vanilla JavaScript (SPA), HTML5, CSS3.
*   **Backend:** Node.js, Express.js.
*   **Database:** MongoDB with Mongoose ODM.
*   **Security:** JWT, Bcrypt, Express-Rate-Limit, Helmet.

---

## 💻 Getting Started

### 1. Prerequisites
- Node.js (v18+)
- MongoDB (Local or Atlas)

### 2. Setup
```bash
# Clone the project
git clone https://github.com/your-username/AgriMart.git

# Install dependencies
npm install

# Create .env in /server
PORT=3000
MONGO_URI=your_mongodb_uri
JWT_SECRET=your_secret_key
```

### 3. Run
```bash
npm run dev
```
The server will start at `http://localhost:3000` and automatically seed initial data.

---

## 👥 Contributors

This project was developed with passion for the farming community by:

*   **Shivam Thakur** 
*   **Keshav Maheshwari**
*   **Abhinav Rawat**

---

## 📜 License
This project is licensed under the MIT License.
