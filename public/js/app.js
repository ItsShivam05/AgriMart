// public/js/app.js - COMPLETE WITH ALL FIXES

const API = "/api";
let user = null,
  token = localStorage.getItem("agri_token"),
  cart = JSON.parse(localStorage.getItem("agri_cart")) || [];

document.addEventListener("DOMContentLoaded", async () => {
  await checkAuth();
  updateBadge();
  renderDD();
  nav("home");
  document.addEventListener("click", (e) => {
    const w = document.getElementById("userWrap"),
      d = document.getElementById("userDD");
    if (w && !w.contains(e.target)) d.classList.remove("show");
  });
  window.addEventListener("scroll", posDD);
  window.addEventListener("resize", posDD);
});

async function checkAuth() {
  if (!token) return;
  try {
    const r = await api("/auth/profile");
    user = r.user;
  } catch {
    token = null;
    user = null;
    localStorage.removeItem("agri_token");
  }
}
async function api(url, method = "GET", data = null) {
  const opts = { method, headers: { "Content-Type": "application/json" } };
  if (token) opts.headers["Authorization"] = "Bearer " + token;
  if (data) opts.body = JSON.stringify(data);
  const res = await fetch(API + url, opts);
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || "Request failed");
  return json;
}

function toggleDD(e) {
  e.stopPropagation();
  const d = document.getElementById("userDD");
  d.classList.toggle("show");
  if (d.classList.contains("show")) posDD();
}
function posDD() {
  const b = document.querySelector("#userWrap .icon-btn"),
    d = document.getElementById("userDD");
  if (!b || !d || !d.classList.contains("show")) return;
  const r = b.getBoundingClientRect();
  d.style.top = r.bottom + 8 + "px";
  d.style.right = Math.max(8, window.innerWidth - r.right) + "px";
  d.style.left = "auto";
}
function closeDD() {
  document.getElementById("userDD").classList.remove("show");
}
function closeMob() {
  document.getElementById("mobileNav").classList.remove("show");
}

function renderDD() {
  const d = document.getElementById("userDD");
  if (!d) return;
  if (user) {
    d.innerHTML = `<div class="dd-header"><h4>${user.fullName}</h4><p>${user.email}</p><span class="dd-role">${user.role}</span></div>
    ${user.role === "admin" ? '<button class="dd-item" onclick="nav(\'admin-dashboard\');closeDD()"><i class="fas fa-tachometer-alt"></i>Admin Dashboard</button>' : ""}
    ${user.role === "supplier" ? '<button class="dd-item" onclick="nav(\'supplier-dashboard\');closeDD()"><i class="fas fa-store"></i>Supplier Dashboard</button>' : ""}
    <button class="dd-item" onclick="nav('my-orders');closeDD()"><i class="fas fa-box"></i>My Orders</button>
    <button class="dd-item" onclick="nav('profile');closeDD()"><i class="fas fa-user-edit"></i>My Profile</button>
    <div class="dd-divider"></div><button class="dd-item logout" onclick="logout()"><i class="fas fa-sign-out-alt"></i>Logout</button>`;
  } else {
    d.innerHTML = `<div class="dd-header"><h4>Welcome!</h4><p>Login or create account</p></div>
    <button class="dd-item" onclick="nav('login');closeDD()"><i class="fas fa-sign-in-alt"></i>Login</button>
    <button class="dd-item" onclick="nav('register');closeDD()"><i class="fas fa-user-plus"></i>Create Account</button>`;
  }
}

function logout() {
  token = null;
  user = null;
  cart = [];
  localStorage.removeItem("agri_token");
  localStorage.removeItem("agri_cart");
  updateBadge();
  renderDD();
  toast("Logged out", "success");
  nav("home");
  closeDD();
}

function nav(page, data = null) {
  closeMob();
  window.scrollTo({ top: 0, behavior: "smooth" });
  document
    .querySelectorAll(".nav-link")
    .forEach((l) => l.classList.toggle("active", l.dataset.page === page));
  const m = document.getElementById("mainContent");
  const pages = {
    home: pgHome,
    shop: pgShop,
    categories: pgCats,
    product: pgProduct,
    cart: pgCart,
    checkout: pgCheckout,
    login: pgLogin,
    register: pgRegister,
    profile: pgProfile,
    "my-orders": pgMyOrders,
    "order-detail": pgOrderDetail,
    "admin-dashboard": pgAdmin,
    "supplier-dashboard": pgSupplier,
    about: pgAbout,
    contact: pgContact,
  };
  (pages[page] || pgHome)(m, data);
}

function toast(msg, type = "info") {
  const c = document.getElementById("toastContainer");
  const icons = {
    success: "check-circle",
    error: "times-circle",
    warning: "exclamation-triangle",
    info: "info-circle",
  };
  const t = document.createElement("div");
  t.className = `toast toast-${type}`;
  t.innerHTML = `<i class="fas fa-${icons[type]}"></i> ${msg}`;
  c.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}
function showLoad() {
  document.getElementById("loadingOverlay").classList.add("show");
}
function hideLoad() {
  document.getElementById("loadingOverlay").classList.remove("show");
}

function updateBadge() {
  const b = document.getElementById("cartBadge");
  const n = cart.reduce((s, i) => s + i.qty, 0);
  b.textContent = n;
  b.style.display = n > 0 ? "flex" : "none";
}
function saveCart() {
  localStorage.setItem("agri_cart", JSON.stringify(cart));
  updateBadge();
}

function addToCart(p, qty = 1) {
  if (p.stock <= 0) {
    toast("This product is out of stock", "error");
    return;
  }
  const ex = cart.find((i) => i.pid === p._id);
  if (ex) {
    if (ex.qty + qty > p.stock) {
      toast(`Only ${p.stock} available. Already ${ex.qty} in cart.`, "warning");
      return;
    }
    ex.qty += qty;
  } else {
    if (qty > p.stock) {
      toast(`Only ${p.stock} available`, "warning");
      return;
    }
    cart.push({
      pid: p._id,
      name: p.name,
      price: p.price,
      image: p.images?.[0] || "",
      qty,
      stock: p.stock,
    });
  }
  saveCart();
  toast(`${p.name} added to cart`, "success");
}
function removeFromCart(pid) {
  cart = cart.filter((i) => i.pid !== pid);
  saveCart();
  pgCart(document.getElementById("mainContent"));
}
function updateCartQty(pid, delta) {
  const item = cart.find((i) => i.pid === pid);
  if (!item) return;
  const nq = item.qty + delta;
  if (nq <= 0) {
    removeFromCart(pid);
    return;
  }
  if (nq > item.stock) {
    toast(`Only ${item.stock} available`, "warning");
    return;
  }
  item.qty = nq;
  saveCart();
  pgCart(document.getElementById("mainContent"));
}

function doSearch() {
  const q = document.getElementById("searchInput").value.trim();
  if (q) nav("shop", { search: q });
}
function stars(r) {
  let h = "";
  for (let i = 1; i <= 5; i++) {
    if (i <= Math.floor(r)) h += '<i class="fas fa-star"></i>';
    else if (i - 0.5 <= r) h += '<i class="fas fa-star-half-alt"></i>';
    else h += '<i class="far fa-star"></i>';
  }
  return h;
}

function pCard(p) {
  const disc = p.originalPrice
    ? Math.round((1 - p.price / p.originalPrice) * 100)
    : 0;
  const oos = p.stock <= 0;
  return `<div class="product-card ${oos ? "out-of-stock" : ""}">
    ${disc > 0 && !oos ? `<span class="product-badge">${disc}% OFF</span>` : ""}
    ${oos ? '<span class="product-badge oos-badge">Out of Stock</span>' : ""}
    <div class="product-image-wrap"><img class="product-image" src="${p.images?.[0] || "https://via.placeholder.com/400x300?text=AgriMart"}" alt="${p.name}" onclick="nav('product','${p._id}')" onerror="this.src='https://via.placeholder.com/400x300?text=AgriMart'"></div>
    <div class="product-info">
      <span class="product-category-tag">${p.category}</span>
      <h3 class="product-name" onclick="nav('product','${p._id}')">${p.name}</h3>
      <div class="product-rating"><span class="stars">${stars(p.ratings?.average || 0)}</span><span class="rating-count">(${p.ratings?.count || 0})</span></div>
      <div class="product-price-row"><span class="current-price">₹${p.price}</span>${p.originalPrice ? `<span class="original-price">₹${p.originalPrice}</span>` : ""}${disc > 0 ? `<span class="discount-tag">${disc}% off</span>` : ""}</div>
      ${oos ? '<p style="color:#e53935;font-size:12px;font-weight:700;margin-top:4px"><i class="fas fa-times-circle"></i> Out of Stock</p>' : `<p style="color:var(--primary);font-size:12px;margin-top:4px"><i class="fas fa-check-circle"></i> ${p.stock} in stock</p>`}
    </div>
    <div class="product-actions">
      <button class="btn btn-green btn-sm" onclick='addToCart(${JSON.stringify({ _id: p._id, name: p.name, price: p.price, images: p.images, stock: p.stock })})' ${oos ? "disabled" : ""}><i class="fas fa-cart-plus"></i> ${oos ? "Unavailable" : "Add to Cart"}</button>
      <button class="btn btn-outline-green btn-sm" onclick="nav('product','${p._id}')"><i class="fas fa-eye"></i> View</button>
    </div></div>`;
}

async function pgHome(c) {
  showLoad();
  try {
    const [f, l] = await Promise.all([
      api("/products?featured=true&limit=8"),
      api("/products?sort=newest&limit=8"),
    ]);
    c.innerHTML = `
    <section class="hero"><div class="hero-content"><h1>Your Trusted <span class="highlight">Agriculture</span> Marketplace</h1><p>Connecting farmers with reliable suppliers for quality seeds, tools, fertilizers, and equipment.</p><div class="hero-buttons"><button class="btn btn-primary btn-lg" onclick="nav('shop')"><i class="fas fa-shopping-bag"></i> Shop Now</button><button class="btn btn-lg" style="background:rgba(255,255,255,.15);color:white;border-color:rgba(255,255,255,.4)" onclick="nav('categories')"><i class="fas fa-th-large"></i> Categories</button></div></div></section>
    <div class="stats-bar">${[
      { i: "seedling", bg: "var(--primary)", n: "500+", t: "Products" },
      { i: "users", bg: "var(--accent)", n: "10,000+", t: "Farmers" },
      { i: "truck", bg: "var(--secondary)", n: "Free", t: "Delivery ₹500+" },
      { i: "headset", bg: "#7b1fa2", n: "24/7", t: "Support" },
    ]
      .map(
        (s) =>
          `<div class="stat-card"><div class="stat-icon-wrap" style="background:${s.bg}"><i class="fas fa-${s.i}"></i></div><h3>${s.n}</h3><p>${s.t}</p></div>`,
      )
      .join("")}</div>
    <section class="section"><div class="section-title"><span class="badge">Browse</span><h2>Shop by Category</h2></div><div class="category-grid">${[
      { id: "seeds", i: "seedling", n: "Seeds", c: "#4caf50", bg: "#e8f5e9" },
      { id: "tools", i: "tools", n: "Tools", c: "#2196f3", bg: "#e3f2fd" },
      {
        id: "fertilizers",
        i: "flask",
        n: "Fertilizers",
        c: "#ff9800",
        bg: "#fff3e0",
      },
      {
        id: "pesticides",
        i: "bug",
        n: "Pesticides",
        c: "#f44336",
        bg: "#ffebee",
      },
      {
        id: "equipment",
        i: "tractor",
        n: "Equipment",
        c: "#9c27b0",
        bg: "#f3e5f5",
      },
      {
        id: "irrigation",
        i: "water",
        n: "Irrigation",
        c: "#00bcd4",
        bg: "#e0f7fa",
      },
    ]
      .map(
        (ct) =>
          `<div class="category-card" onclick="nav('shop',{category:'${ct.id}'})"><div class="cat-icon" style="background:${ct.bg};color:${ct.c}"><i class="fas fa-${ct.i}"></i></div><h3>${ct.n}</h3></div>`,
      )
      .join("")}</div></section>
    <section class="section-full" style="background:var(--bg-section);padding:70px 24px"><div style="max-width:1440px;margin:0 auto"><div class="section-title"><span class="badge">⭐ Featured</span><h2>Featured Products</h2></div><div class="product-grid">${f.products.map((p) => pCard(p)).join("")}</div></div></section>
    <section class="section"><div class="section-title"><span class="badge">🆕 New</span><h2>New Arrivals</h2></div><div class="product-grid">${l.products.map((p) => pCard(p)).join("")}</div><div style="text-align:center;margin-top:36px"><button class="btn btn-green btn-lg" onclick="nav('shop')">View All <i class="fas fa-arrow-right"></i></button></div></section>`;
  } catch (e) {
    c.innerHTML = `<div class="empty-state"><h3>Error</h3><p>${e.message}</p></div>`;
  }
  hideLoad();
}

async function pgShop(c, filters = {}) {
  showLoad();
  try {
    let q = "/products?limit=12";
    if (filters?.category) q += `&category=${filters.category}`;
    if (filters?.search) q += `&search=${encodeURIComponent(filters.search)}`;
    if (filters?.sort) q += `&sort=${filters.sort}`;
    if (filters?.page) q += `&page=${filters.page}`;
    if (filters?.minPrice) q += `&minPrice=${filters.minPrice}`;
    if (filters?.maxPrice) q += `&maxPrice=${filters.maxPrice}`;
    const r = await api(q);
    window._cf = filters || {};
    c.innerHTML = `<div class="shop-layout"><aside class="filter-sidebar"><h3><i class="fas fa-sliders-h"></i> Filters</h3><div class="filter-group"><h4>Category</h4>${["seeds", "tools", "fertilizers", "pesticides", "equipment", "irrigation"].map((ct) => `<label class="filter-opt"><input type="radio" name="cat" value="${ct}" ${filters?.category === ct ? "checked" : ""} onchange="nav('shop',{...window._cf,category:this.value})">${ct.charAt(0).toUpperCase() + ct.slice(1)}</label>`).join("")}<label class="filter-opt"><input type="radio" name="cat" value="" ${!filters?.category ? "checked" : ""} onchange="nav('shop',{...window._cf,category:''})">All</label></div><div class="filter-group"><h4>Price</h4><div class="price-inputs"><input type="number" placeholder="Min" id="fMin" value="${filters?.minPrice || ""}"><span>–</span><input type="number" placeholder="Max" id="fMax" value="${filters?.maxPrice || ""}"></div><button class="btn btn-green btn-sm" style="margin-top:10px;width:100%" onclick="nav('shop',{...window._cf,minPrice:document.getElementById('fMin').value,maxPrice:document.getElementById('fMax').value})">Apply</button></div><button class="btn btn-ghost btn-sm" style="width:100%" onclick="nav('shop')">Clear</button></aside>
    <div><div class="sort-row"><span class="results-text">${r.pagination.total} products</span><select onchange="nav('shop',{...window._cf,sort:this.value})"><option value="newest" ${filters?.sort === "newest" ? "selected" : ""}>Newest</option><option value="price-low" ${filters?.sort === "price-low" ? "selected" : ""}>Price Low-High</option><option value="price-high" ${filters?.sort === "price-high" ? "selected" : ""}>Price High-Low</option><option value="rating" ${filters?.sort === "rating" ? "selected" : ""}>Top Rated</option><option value="name" ${filters?.sort === "name" ? "selected" : ""}>Name A-Z</option></select></div>
    ${
      r.products.length
        ? `<div class="product-grid">${r.products.map((p) => pCard(p)).join("")}</div>${
            r.pagination.pages > 1
              ? `<div class="pagination">${Array.from(
                  { length: r.pagination.pages },
                  (_, i) => i + 1,
                )
                  .map(
                    (p) =>
                      `<button class="page-btn ${p === r.pagination.page ? "active" : ""}" onclick="nav('shop',{...window._cf,page:${p}})">${p}</button>`,
                  )
                  .join("")}</div>`
              : ""
          }`
        : `<div class="empty-state"><h3>No products found</h3></div>`
    }</div></div>`;
  } catch (e) {
    c.innerHTML = `<div class="empty-state"><h3>Error</h3><p>${e.message}</p></div>`;
  }
  hideLoad();
}

function pgCats(c) {
  c.innerHTML = `<section class="section"><div class="section-title"><h2>All Categories</h2></div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:24px">${[
    {
      id: "seeds",
      i: "seedling",
      n: "Seeds",
      d: "Vegetable, fruit, grain seeds",
      c: "#4caf50",
      bg: "#e8f5e9",
    },
    {
      id: "tools",
      i: "tools",
      n: "Farm Tools",
      d: "Hand & garden tools",
      c: "#2196f3",
      bg: "#e3f2fd",
    },
    {
      id: "fertilizers",
      i: "flask",
      n: "Fertilizers",
      d: "Organic & chemical",
      c: "#ff9800",
      bg: "#fff3e0",
    },
    {
      id: "pesticides",
      i: "bug",
      n: "Pesticides",
      d: "Pest control",
      c: "#f44336",
      bg: "#ffebee",
    },
    {
      id: "equipment",
      i: "tractor",
      n: "Equipment",
      d: "Sprayers & machines",
      c: "#9c27b0",
      bg: "#f3e5f5",
    },
    {
      id: "irrigation",
      i: "water",
      n: "Irrigation",
      d: "Drip & sprinkler",
      c: "#00bcd4",
      bg: "#e0f7fa",
    },
  ]
    .map(
      (ct) =>
        `<div class="category-card" onclick="nav('shop',{category:'${ct.id}'})" style="padding:44px 24px"><div class="cat-icon" style="background:${ct.bg};color:${ct.c};width:80px;height:80px;font-size:36px"><i class="fas fa-${ct.i}"></i></div><h3 style="font-size:20px;margin-top:8px">${ct.n}</h3><p style="font-size:14px;margin-top:4px">${ct.d}</p></div>`,
    )
    .join("")}</div></section>`;
}

// =====================================================
// REVIEW HELPER FUNCTIONS
// =====================================================

// Get avatar color based on name
function getAvatarColor(name) {
  const colors = [
    "#2e7d32",
    "#1565c0",
    "#6a1b9a",
    "#c62828",
    "#ef6c00",
    "#00838f",
    "#4527a0",
    "#283593",
    "#d84315",
    "#00695c",
    "#ad1457",
    "#37474f",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

// Get initials from name
function getInitials(name) {
  if (!name) return "?";
  const parts = name.trim().split(" ");
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.substring(0, 2).toUpperCase();
}

// Get rating label text
function getRatingLabel(r) {
  const labels = {
    5: "Excellent",
    4: "Good",
    3: "Average",
    2: "Poor",
    1: "Terrible",
  };
  return labels[r] || "";
}

// Time ago string
function timeAgo(dateStr) {
  const now = new Date();
  const date = new Date(dateStr);
  const diff = Math.floor((now - date) / 1000);

  if (diff < 60) return "Just now";
  if (diff < 3600) return Math.floor(diff / 60) + " minutes ago";
  if (diff < 86400) return Math.floor(diff / 3600) + " hours ago";
  if (diff < 2592000) return Math.floor(diff / 86400) + " days ago";
  if (diff < 31536000) return Math.floor(diff / 2592000) + " months ago";
  return Math.floor(diff / 31536000) + " years ago";
}

// Calculate rating distribution
function getRatingDistribution(reviews) {
  const dist = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach((r) => {
    const rating = Math.round(r.rating);
    if (dist[rating] !== undefined) dist[rating]++;
  });
  return dist;
}

// Build review summary HTML (average + bar chart)
function buildReviewSummary(reviews, avgRating, totalCount) {
  const dist = getRatingDistribution(reviews);
  const maxCount = Math.max(...Object.values(dist), 1);

  return `
    <div class="reviews-summary-box">
        <div class="review-avg-section">
            <div class="review-avg-number">${avgRating.toFixed(1)}</div>
            <div class="review-avg-stars"><span class="stars">${stars(avgRating)}</span></div>
            <div class="review-avg-count">${totalCount} review${totalCount !== 1 ? "s" : ""}</div>
        </div>
        <div class="review-bars-section">
            ${[5, 4, 3, 2, 1]
              .map((r) => {
                const count = dist[r];
                const pct =
                  totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
                return `
                <div class="review-bar-row">
                    <span class="review-bar-label">${r} <i class="fas fa-star"></i></span>
                    <div class="review-bar-bg">
                        <div class="review-bar-fill review-bar-${r}" style="width: ${pct}%"></div>
                    </div>
                    <span class="review-bar-count">${count}</span>
                </div>`;
              })
              .join("")}
        </div>
    </div>`;
}

// Build single review card HTML
function buildReviewCard(review) {
  const color = getAvatarColor(review.userName || "User");
  const initials = getInitials(review.userName || "User");
  const rating = Math.round(review.rating);

  return `
    <div class="review-card">
        <div class="review-card-head">
            <div class="review-user-info">
                <div class="review-avatar" style="background: ${color}">
                    ${initials}
                </div>
                <div>
                    <div class="review-user-name">${review.userName || "Anonymous"}</div>
                    <div class="review-stars-row">
                        <span class="stars">${stars(review.rating)}</span>
                    </div>
                </div>
            </div>
            <div style="text-align: right;">
                <div class="review-rating-badge rating-${rating}">
                    ${review.rating} <i class="fas fa-star" style="font-size: 11px;"></i>
                    ${getRatingLabel(rating)}
                </div>
                <div class="review-date" style="margin-top: 6px;">
                    <i class="far fa-clock"></i> ${timeAgo(review.date)}
                </div>
            </div>
        </div>
        <div class="review-comment">${review.comment}</div>
        <div class="review-verified">
            <i class="fas fa-check-circle"></i> Verified Purchase
        </div>
    </div>`;
}

// Build write review form
function buildWriteReviewForm(productId) {
  return `
    <div class="write-review-card">
        <h3><i class="fas fa-pen"></i> Write a Review</h3>
        
        <label style="font-size: 14px; font-weight: 600; display: block; margin-bottom: 10px;">
            Your Rating *
        </label>
        <div class="star-picker" id="starPicker">
            ${[1, 2, 3, 4, 5]
              .map(
                (n) => `
                <button class="star-pick-btn" data-rating="${n}" 
                        onclick="pickStar(${n})">
                    <i class="fas fa-star"></i>
                    <span class="star-label">${getRatingLabel(n)}</span>
                </button>
            `,
              )
              .join("")}
        </div>
        
        <div class="selected-rating-text" id="selectedRatingText" style="display: none;">
            You selected: <span class="stars" id="selectedStarsDisplay"></span>
            <strong id="selectedRatingLabel"></strong>
        </div>
        
        <input type="hidden" id="reviewRatingValue" value="">

        <label style="font-size: 14px; font-weight: 600; display: block; margin-bottom: 8px;">
            Your Review *
        </label>
        <textarea class="review-textarea" id="reviewComment" 
            placeholder="Share your experience with this product. What did you like or dislike? How was the quality? Would you recommend it to others?"
            maxlength="1000"
            oninput="updateCharCount()"></textarea>
        <div class="review-char-count">
            <span id="charCount">0</span>/1000 characters
        </div>

        <div class="review-submit-row">
            <p style="font-size: 12px; color: var(--text-muted);">
                <i class="fas fa-info-circle"></i> 
                Your review will be visible to everyone
            </p>
            <button class="btn btn-green" onclick="submitReview('${productId}')">
                <i class="fas fa-paper-plane"></i> Submit Review
            </button>
        </div>
    </div>`;
}

// Build login prompt for non-logged-in users
function buildReviewLoginPrompt() {
  return `
    <div class="review-login-prompt">
        <i class="fas fa-lock"></i>
        <h4>Login Required</h4>
        <p>Please login to write a review for this product</p>
        <button class="btn btn-green" onclick="nav('login')">
            <i class="fas fa-sign-in-alt"></i> Login to Review
        </button>
    </div>`;
}

// Build the complete reviews section
function buildReviewsSection(product) {
  const reviews = product.reviews || [];
  const avgRating = product.ratings?.average || 0;
  const totalCount = product.ratings?.count || 0;
  const hasReviewed = user
    ? reviews.some(
        (r) => r.user === user.id || (r.user && r.user._id === user.id),
      )
    : false;

  let reviewsListHtml = "";

  if (reviews.length === 0) {
    reviewsListHtml = `
        <div class="no-reviews">
            <div class="no-rev-icon"><i class="far fa-comment-dots"></i></div>
            <h4>No Reviews Yet</h4>
            <p>Be the first to review this product!</p>
        </div>`;
  } else {
    // Sort reviews: newest first
    const sortedReviews = [...reviews].sort(
      (a, b) => new Date(b.date) - new Date(a.date),
    );

    reviewsListHtml = `
        <div class="reviews-controls">
            <span style="font-size: 14px; color: var(--text-muted); font-weight: 500;">
                Showing ${reviews.length} review${reviews.length !== 1 ? "s" : ""}
            </span>
            <div class="reviews-filter-btns">
                <button class="rev-filter-btn active" onclick="filterReviews('all', this)">
                    All (${reviews.length})
                </button>
                ${[5, 4, 3, 2, 1]
                  .map((r) => {
                    const count = reviews.filter(
                      (rv) => Math.round(rv.rating) === r,
                    ).length;
                    return count > 0
                      ? `
                        <button class="rev-filter-btn" onclick="filterReviews(${r}, this)">
                            ${r}★ (${count})
                        </button>`
                      : "";
                  })
                  .join("")}
            </div>
        </div>
        <div id="reviewsList">
            ${sortedReviews.map((r) => buildReviewCard(r)).join("")}
        </div>`;
  }

  // Write review section
  let writeSection = "";
  if (!user) {
    writeSection = buildReviewLoginPrompt();
  } else if (user.role === "customer") {
    if (hasReviewed) {
      writeSection = `
            <div style="text-align: center; padding: 24px; background: var(--primary-pale); 
                        border-radius: var(--radius); margin-top: 24px; border: 1px solid var(--primary-light);">
                <i class="fas fa-check-circle" style="font-size: 28px; color: var(--primary); margin-bottom: 8px;"></i>
                <h4 style="color: var(--primary-dark);">You've Already Reviewed</h4>
                <p style="font-size: 13px; color: var(--text-muted);">
                    Thank you for sharing your feedback!
                </p>
            </div>`;
    } else {
      writeSection = buildWriteReviewForm(product._id);
    }
  } else {
    writeSection = `
        <div style="text-align: center; padding: 20px; background: var(--bg); 
                    border-radius: var(--radius); margin-top: 24px; border: 1px dashed var(--border);">
            <p style="font-size: 13px; color: var(--text-muted);">
                <i class="fas fa-info-circle"></i> 
                Only customers can write reviews
            </p>
        </div>`;
  }

  return `
    <section class="reviews-section">
        <div class="reviews-header">
            <h2><i class="fas fa-star" style="color: #f59e0b;"></i> Customer Reviews</h2>
        </div>
        
        ${reviews.length > 0 ? buildReviewSummary(reviews, avgRating, totalCount) : ""}
        
        ${reviewsListHtml}
        
        ${writeSection}
    </section>`;
}

// Store reviews globally for filtering
window._currentReviews = [];

// Star picker handler
function pickStar(rating) {
  // Update visual selection
  document.querySelectorAll(".star-pick-btn").forEach((btn) => {
    const r = parseInt(btn.dataset.rating);
    if (r <= rating) {
      btn.classList.add("selected");
    } else {
      btn.classList.remove("selected");
    }
  });

  // Store value
  document.getElementById("reviewRatingValue").value = rating;

  // Show selected text
  const textEl = document.getElementById("selectedRatingText");
  const starsEl = document.getElementById("selectedStarsDisplay");
  const labelEl = document.getElementById("selectedRatingLabel");

  if (textEl) textEl.style.display = "flex";
  if (starsEl) starsEl.innerHTML = stars(rating);
  if (labelEl) labelEl.textContent = getRatingLabel(rating);
}

// Character counter for review textarea
function updateCharCount() {
  const textarea = document.getElementById("reviewComment");
  const counter = document.getElementById("charCount");
  if (textarea && counter) {
    counter.textContent = textarea.value.length;
  }
}

// Filter reviews by star rating
function filterReviews(rating, btn) {
  // Update active button
  document
    .querySelectorAll(".rev-filter-btn")
    .forEach((b) => b.classList.remove("active"));
  if (btn) btn.classList.add("active");

  const list = document.getElementById("reviewsList");
  if (!list || !window._currentReviews) return;

  let filtered;
  if (rating === "all") {
    filtered = window._currentReviews;
  } else {
    filtered = window._currentReviews.filter(
      (r) => Math.round(r.rating) === rating,
    );
  }

  if (filtered.length === 0) {
    list.innerHTML = `
        <div style="text-align: center; padding: 40px; color: var(--text-muted);">
            <i class="far fa-comment-dots" style="font-size: 36px; margin-bottom: 10px;"></i>
            <p>No ${rating}-star reviews yet</p>
        </div>`;
  } else {
    const sorted = [...filtered].sort(
      (a, b) => new Date(b.date) - new Date(a.date),
    );
    list.innerHTML = sorted.map((r) => buildReviewCard(r)).join("");
  }
}

// Submit review
async function submitReview(productId) {
  const ratingValue = document.getElementById("reviewRatingValue")?.value;
  const comment = document.getElementById("reviewComment")?.value?.trim();

  if (!ratingValue) {
    toast("Please select a star rating", "warning");
    return;
  }

  if (!comment || comment.length < 5) {
    toast("Please write a review (minimum 5 characters)", "warning");
    return;
  }

  if (comment.length > 1000) {
    toast("Review too long. Maximum 1000 characters.", "warning");
    return;
  }

  showLoad();
  try {
    await api(`/products/${productId}/review`, "POST", {
      rating: parseInt(ratingValue),
      comment: comment,
    });
    toast("Review submitted successfully! Thank you! 🎉", "success");
    // Reload the product page to show new review
    nav("product", productId);
  } catch (e) {
    toast(e.message, "error");
  }
  hideLoad();
}

// =====================================================
// UPDATED: Product Detail Page WITH FULL REVIEWS
// =====================================================
async function pgProduct(c, pid) {
  showLoad();
  try {
    const r = await api(`/products/${pid}`);
    const p = r.product;
    const disc = p.originalPrice
      ? Math.round((1 - p.price / p.originalPrice) * 100)
      : 0;
    const oos = p.stock <= 0;

    // Store reviews globally for filtering
    window._currentReviews = p.reviews || [];

    c.innerHTML = `
        <!-- Product Detail -->
        <div class="product-detail">
            <div class="detail-image-wrap">
                <img src="${p.images?.[0] || "https://via.placeholder.com/600x480?text=AgriMart"}" 
                     alt="${p.name}"
                     onerror="this.src='https://via.placeholder.com/600x480?text=AgriMart'">
            </div>
            <div class="detail-info">
                <span class="product-category-tag">${p.category}</span>
                <h1>${p.name}</h1>
                
                <div class="product-rating" style="margin: 12px 0;">
                    <span class="stars">${stars(p.ratings?.average || 0)}</span>
                    <span class="rating-count">
                        ${(p.ratings?.average || 0).toFixed(1)} 
                        (${p.ratings?.count || 0} reviews)
                    </span>
                </div>
                
                <div class="detail-price-row">
                    <span class="current-price">₹${p.price}</span>
                    ${p.originalPrice ? `<span class="original-price">₹${p.originalPrice}</span>` : ""}
                    ${disc > 0 ? `<span class="discount-tag">${disc}% off</span>` : ""}
                </div>
                
                ${
                  oos
                    ? `
                <div style="background:#ffebee;color:#c62828;padding:14px 20px;border-radius:10px;
                            font-weight:700;margin:16px 0;text-align:center;font-size:16px">
                    <i class="fas fa-exclamation-circle"></i> OUT OF STOCK
                    <br><small style="font-weight:400;font-size:12px">
                        Currently unavailable. Check back later.
                    </small>
                </div>`
                    : `
                <p style="color:var(--primary);font-weight:600;margin:14px 0;font-size:15px">
                    <i class="fas fa-check-circle"></i> ${p.stock} units in stock
                </p>`
                }
                
                <p class="detail-description">${p.description}</p>
                
                <div class="detail-meta">
                    ${[
                      ["Brand", p.brand || "N/A"],
                      ["Weight", p.weight || "N/A"],
                      [
                        "Seller",
                        p.supplier?.companyName ||
                          p.supplier?.fullName ||
                          "AgriMart",
                      ],
                    ]
                      .map(
                        ([l, v]) => `
                        <div class="meta-item">
                            <span class="meta-label">${l}</span>
                            <span class="meta-value">${v}</span>
                        </div>
                    `,
                      )
                      .join("")}
                </div>
                
                ${
                  !oos
                    ? `
                <div class="qty-selector">
                    <label>Quantity:</label>
                    <button class="qty-btn" onclick="chDQ(-1,${p.stock})">−</button>
                    <span class="qty-val" id="dQty">1</span>
                    <button class="qty-btn" onclick="chDQ(1,${p.stock})">+</button>
                    <span style="font-size:12px;color:var(--text-muted);margin-left:10px">
                        Max: ${p.stock}
                    </span>
                </div>`
                    : ""
                }
                
                <div class="detail-btns">
                    <button class="btn btn-green btn-lg" 
                            onclick='addDC(${JSON.stringify({ _id: p._id, name: p.name, price: p.price, images: p.images, stock: p.stock })})'
                            ${oos ? "disabled" : ""}>
                        <i class="fas fa-cart-plus"></i> ${oos ? "Out of Stock" : "Add to Cart"}
                    </button>
                    ${
                      !oos
                        ? `
                    <button class="btn btn-primary btn-lg" 
                            onclick='buyNow(${JSON.stringify({ _id: p._id, name: p.name, price: p.price, images: p.images, stock: p.stock })})'>
                        <i class="fas fa-bolt"></i> Buy Now
                    </button>`
                        : ""
                    }
                </div>
            </div>
        </div>
        
        <!-- Reviews Section -->
        ${buildReviewsSection(p)}
        `;
  } catch (e) {
    c.innerHTML = `
        <div class="empty-state">
            <div class="empty-icon"><i class="fas fa-exclamation-triangle"></i></div>
            <h3>Product Not Found</h3>
            <p>${e.message}</p>
            <button class="btn btn-green" onclick="nav('shop')">
                <i class="fas fa-shopping-bag"></i> Browse Products
            </button>
        </div>`;
  }
  hideLoad();
}

let dQty = 1;
function chDQ(d, max) {
  dQty = Math.max(1, Math.min(max, dQty + d));
  document.getElementById("dQty").textContent = dQty;
}
function addDC(p) {
  if (p.stock <= 0) {
    toast("Out of stock", "error");
    return;
  }
  addToCart(p, dQty);
  dQty = 1;
}
function buyNow(p) {
  if (p.stock <= 0) {
    toast("Out of stock", "error");
    return;
  }
  addToCart(p, dQty);
  dQty = 1;
  nav("checkout");
}
async function submitRev(pid) {
  try {
    const r = document.getElementById("revR").value,
      cm = document.getElementById("revC").value;
    if (!cm || cm.trim().length < 3) {
      toast("Write a comment", "warning");
      return;
    }
    await api(`/products/${pid}/review`, "POST", { rating: r, comment: cm });
    toast("Review submitted!", "success");
    nav("product", pid);
  } catch (e) {
    toast(e.message, "error");
  }
}

function pgCart(c) {
  if (!cart.length) {
    c.innerHTML = `<div class="empty-state"><div class="empty-icon"><i class="fas fa-shopping-cart"></i></div><h3>Cart Empty</h3><button class="btn btn-green btn-lg" onclick="nav('shop')">Shop Now</button></div>`;
    return;
  }
  const sub = cart.reduce((s, i) => s + i.price * i.qty, 0),
    ship = sub >= 500 ? 0 : 50,
    tot = sub + ship;
  c.innerHTML = `<div class="cart-page"><h2><i class="fas fa-shopping-cart"></i> Cart (${cart.length})</h2><div class="cart-layout"><div>${cart
    .map((i) => {
      const oos = i.stock <= 0;
      return `<div class="cart-item ${oos ? "cart-item-oos" : ""}"><img class="cart-item-img" src="${i.image || "https://via.placeholder.com/100"}" onerror="this.src='https://via.placeholder.com/100'"><div class="cart-item-body"><h4 class="cart-item-name">${i.name}</h4>${oos ? '<p style="color:#e53935;font-weight:700;font-size:13px"><i class="fas fa-exclamation-circle"></i> Out of Stock — Please remove</p>' : `<p class="cart-item-price">₹${i.price} × ${i.qty} = <strong>₹${i.price * i.qty}</strong></p><div class="cart-item-qty"><button class="qty-btn" onclick="updateCartQty('${i.pid}',-1)">−</button><span class="qty-val">${i.qty}</span><button class="qty-btn" onclick="updateCartQty('${i.pid}',1)">+</button><span style="font-size:11px;color:var(--text-muted);margin-left:8px">(max ${i.stock})</span></div>`}</div><button class="cart-item-remove" onclick="removeFromCart('${i.pid}')"><i class="fas fa-trash-alt"></i></button></div>`;
    })
    .join("")}</div>
  <div class="cart-summary"><h3>Summary</h3><div class="summary-row"><span>Subtotal</span><span>₹${sub}</span></div><div class="summary-row"><span>Shipping</span><span>${ship === 0 ? '<span style="color:var(--primary);font-weight:700">FREE</span>' : "₹" + ship}</span></div><div class="summary-row total"><span>Total</span><span>₹${tot}</span></div><button class="btn btn-green btn-lg" onclick="${user ? "proceedCheckout()" : "toast('Please login','warning');nav('login')"}"><i class="fas fa-lock"></i> Checkout</button><button class="btn btn-ghost btn-sm" style="width:100%;margin-top:8px" onclick="nav('shop')"><i class="fas fa-arrow-left"></i> Continue Shopping</button></div></div></div>`;
}
function proceedCheckout() {
  const oos = cart.filter((i) => i.stock <= 0);
  if (oos.length) {
    toast("Remove out-of-stock items first", "error");
    return;
  }
  const over = cart.filter((i) => i.qty > i.stock);
  if (over.length) {
    toast(`"${over[0].name}" only has ${over[0].stock} available`, "error");
    return;
  }
  nav("checkout");
}

function pgCheckout(c) {
  if (!user) {
    nav("login");
    return;
  }
  if (!cart.length) {
    nav("cart");
    return;
  }
  if (cart.some((i) => i.stock <= 0)) {
    toast("Remove out-of-stock items", "error");
    nav("cart");
    return;
  }
  const sub = cart.reduce((s, i) => s + i.price * i.qty, 0),
    ship = sub >= 500 ? 0 : 50,
    tot = sub + ship;
  c.innerHTML = `<div class="checkout-page"><h2><i class="fas fa-credit-card"></i> Checkout</h2><div class="checkout-card">
    <div class="form-section"><h3><i class="fas fa-map-marker-alt"></i> Shipping Address</h3><div class="form-grid">
      <div class="form-group"><label>Name *</label><input type="text" id="sN" value="${user.fullName}"></div>
      <div class="form-group"><label>Phone *</label><input type="tel" id="sP" value="${user.phone}"></div>
      <div class="form-group full-width"><label>Street *</label><input type="text" id="sS" value="${user.address?.street || ""}"></div>
      <div class="form-group"><label>City *</label><input type="text" id="sC" value="${user.address?.city || ""}"></div>
      <div class="form-group"><label>State *</label><input type="text" id="sSt" value="${user.address?.state || ""}"></div>
      <div class="form-group"><label>PIN *</label><input type="text" id="sPi" value="${user.address?.pincode || ""}"></div>
      <div class="form-group"><label>Landmark</label><input type="text" id="sL"></div>
      <div class="form-group full-width"><label>Notes</label><textarea id="oN"></textarea></div>
    </div></div>
    <div class="form-section"><h3><i class="fas fa-money-bill-wave"></i> Payment</h3><div class="payment-grid">
      <label class="pay-option selected"><input type="radio" name="pay" checked><span class="pay-icon"><i class="fas fa-money-bill-wave"></i></span><div class="pay-info"><strong>Cash on Delivery</strong><small>Pay when received</small></div></label>
      <label class="pay-option disabled" onclick="toast('UPI not available','warning')"><input type="radio" disabled><span class="pay-icon"><i class="fas fa-mobile-alt"></i></span><div class="pay-info"><strong>UPI</strong></div><span class="pay-unavailable">Not Available</span></label>
      <label class="pay-option disabled" onclick="toast('Card not available','warning')"><input type="radio" disabled><span class="pay-icon"><i class="fas fa-credit-card"></i></span><div class="pay-info"><strong>Card</strong></div><span class="pay-unavailable">Not Available</span></label>
      <label class="pay-option disabled" onclick="toast('Net Banking not available','warning')"><input type="radio" disabled><span class="pay-icon"><i class="fas fa-university"></i></span><div class="pay-info"><strong>Net Banking</strong></div><span class="pay-unavailable">Not Available</span></label>
    </div></div>
    <div class="form-section"><h3><i class="fas fa-receipt"></i> Summary</h3>
      ${cart.map((i) => `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border-light);font-size:14px"><span>${i.name} × ${i.qty}</span><strong>₹${i.price * i.qty}</strong></div>`).join("")}
      <div style="display:flex;justify-content:space-between;padding:8px 0;font-size:14px"><span>Shipping</span><span>${ship === 0 ? "FREE" : "₹" + ship}</span></div>
      <div style="display:flex;justify-content:space-between;padding:14px 0;font-size:22px;font-weight:800;color:var(--primary-dark);border-top:2px solid var(--border);margin-top:8px"><span>Total</span><span>₹${tot}</span></div>
    </div>
    <button class="btn btn-green btn-lg" style="width:100%" onclick="placeOrder()"><i class="fas fa-check-circle"></i> Place Order – ₹${tot}</button>
  </div></div>`;
}

async function placeOrder() {
  const sN = document.getElementById("sN").value.trim(),
    sP = document.getElementById("sP").value.trim(),
    sS = document.getElementById("sS").value.trim(),
    sC = document.getElementById("sC").value.trim(),
    sSt = document.getElementById("sSt").value.trim(),
    sPi = document.getElementById("sPi").value.trim(),
    sL = document.getElementById("sL").value.trim(),
    oN = document.getElementById("oN").value.trim();
  if (!sN || !sP || !sS || !sC || !sSt || !sPi) {
    toast("Fill all required fields", "warning");
    return;
  }
  showLoad();
  try {
    const r = await api("/orders", "POST", {
      items: cart.map((i) => ({ productId: i.pid, quantity: i.qty })),
      shippingAddress: {
        fullName: sN,
        phone: sP,
        street: sS,
        city: sC,
        state: sSt,
        pincode: sPi,
        landmark: sL,
        country: "India",
      },
      paymentMethod: "cod",
      notes: oN,
    });
    cart = [];
    localStorage.removeItem("agri_cart");
    updateBadge();
    toast("Order placed! 🎉", "success");
    nav("order-detail", r.order._id);
  } catch (e) {
    toast(e.message, "error");
  }
  hideLoad();
}

function pgLogin(c) {
  if (user) {
    nav("home");
    return;
  }
  c.innerHTML = `<div class="auth-page"><div class="auth-card"><h2><i class="fas fa-leaf" style="color:var(--primary)"></i></h2><h2>Welcome Back</h2><p class="subtitle">Login to AgriMart</p><div class="form-group"><label>Email</label><input type="email" id="lE" placeholder="your@email.com"></div><div class="form-group"><label>Password</label><input type="password" id="lP" placeholder="Password" onkeypress="if(event.key==='Enter')doLogin()"></div><button class="btn btn-green btn-lg" onclick="doLogin()"><i class="fas fa-sign-in-alt"></i> Login</button><p class="auth-switch">No account? <a onclick="nav('register')">Register</a></p></div></div>`;
}

async function doLogin() {
  const e = document.getElementById("lE").value.trim(),
    p = document.getElementById("lP").value;
  if (!e || !p) {
    toast("Enter email and password", "warning");
    return;
  }
  showLoad();
  try {
    const r = await api("/auth/login", "POST", { email: e, password: p });
    token = r.token;
    user = r.user;
    localStorage.setItem("agri_token", token);
    renderDD();
    toast(`Welcome, ${user.fullName}!`, "success");
    nav(
      user.role === "admin"
        ? "admin-dashboard"
        : user.role === "supplier"
          ? "supplier-dashboard"
          : "home",
    );
  } catch (e) {
    toast(e.message, "error");
  }
  hideLoad();
}

function pgRegister(c) {
  if (user) {
    nav("home");
    return;
  }
  c.innerHTML = `<div class="auth-page" style="max-width:520px"><div class="auth-card"><h2>Create Account</h2><p class="subtitle">Join AgriMart</p><div class="role-selector"><div class="role-btn selected" onclick="selRole(this,'customer')"><i class="fas fa-user"></i>Customer</div><div class="role-btn" onclick="selRole(this,'supplier')"><i class="fas fa-store"></i>Supplier</div></div><input type="hidden" id="rR" value="customer"><div class="form-grid"><div class="form-group"><label>Name *</label><input type="text" id="rN"></div><div class="form-group"><label>Phone *</label><input type="tel" id="rPh"></div><div class="form-group full-width"><label>Email *</label><input type="email" id="rE"></div><div class="form-group full-width"><label>Password *</label><input type="password" id="rPw" placeholder="Min 6 chars"></div><div class="form-group"><label>City</label><input type="text" id="rCi"></div><div class="form-group"><label>State</label><input type="text" id="rSt"></div><div class="form-group full-width"><label>Address</label><input type="text" id="rAd"></div><div class="form-group"><label>PIN</label><input type="text" id="rPn"></div></div><div id="supF" style="display:none"><div class="form-grid"><div class="form-group"><label>Company</label><input type="text" id="rCo"></div><div class="form-group"><label>GST</label><input type="text" id="rGs"></div></div></div><div id="cusF"><div class="form-grid"><div class="form-group"><label>Farm Size</label><input type="text" id="rFs"></div><div class="form-group"><label>Crops</label><input type="text" id="rCr"></div></div></div><button class="btn btn-green btn-lg" onclick="doRegister()"><i class="fas fa-user-plus"></i> Register</button><p class="auth-switch">Have account? <a onclick="nav('login')">Login</a></p></div></div>`;
}
function selRole(el, r) {
  document
    .querySelectorAll(".role-btn")
    .forEach((b) => b.classList.remove("selected"));
  el.classList.add("selected");
  document.getElementById("rR").value = r;
  document.getElementById("supF").style.display =
    r === "supplier" ? "block" : "none";
  document.getElementById("cusF").style.display =
    r === "customer" ? "block" : "none";
}
async function doRegister() {
  const d = {
    fullName: document.getElementById("rN").value.trim(),
    email: document.getElementById("rE").value.trim(),
    password: document.getElementById("rPw").value,
    phone: document.getElementById("rPh").value.trim(),
    role: document.getElementById("rR").value,
    address: {
      street: document.getElementById("rAd").value.trim(),
      city: document.getElementById("rCi").value.trim(),
      state: document.getElementById("rSt").value.trim(),
      pincode: document.getElementById("rPn").value.trim(),
    },
  };
  if (!d.fullName || !d.email || !d.password || !d.phone) {
    toast("Fill required fields", "warning");
    return;
  }
  if (d.password.length < 6) {
    toast("Password min 6 chars", "warning");
    return;
  }
  if (d.role === "supplier") {
    d.companyName = document.getElementById("rCo").value.trim();
    d.gstNumber = document.getElementById("rGs").value.trim();
  } else {
    d.farmSize = document.getElementById("rFs").value.trim();
    d.cropTypes = document.getElementById("rCr").value.trim();
  }
  showLoad();
  try {
    const r = await api("/auth/register", "POST", d);
    token = r.token;
    user = r.user;
    localStorage.setItem("agri_token", token);
    renderDD();
    toast("Account created!", "success");
    nav("home");
  } catch (e) {
    toast(e.message, "error");
  }
  hideLoad();
}

function pgProfile(c) {
  if (!user) {
    nav("login");
    return;
  }
  c.innerHTML = `<div class="auth-page" style="max-width:580px"><div class="auth-card"><h2>My Profile</h2><p class="subtitle">${user.role} account</p><div class="form-grid"><div class="form-group"><label>Name</label><input type="text" id="pN" value="${user.fullName}"></div><div class="form-group"><label>Phone</label><input type="tel" id="pPh" value="${user.phone}"></div><div class="form-group full-width"><label>Email</label><input value="${user.email}" disabled style="opacity:.6"></div><div class="form-group full-width"><label>Street</label><input type="text" id="pS" value="${user.address?.street || ""}"></div><div class="form-group"><label>City</label><input type="text" id="pCi" value="${user.address?.city || ""}"></div><div class="form-group"><label>State</label><input type="text" id="pSt" value="${user.address?.state || ""}"></div><div class="form-group"><label>PIN</label><input type="text" id="pPn" value="${user.address?.pincode || ""}"></div></div><button class="btn btn-green btn-lg" onclick="saveProf()"><i class="fas fa-save"></i> Save</button></div></div>`;
}
async function saveProf() {
  showLoad();
  try {
    const r = await api("/auth/profile", "PUT", {
      fullName: document.getElementById("pN").value.trim(),
      phone: document.getElementById("pPh").value.trim(),
      address: {
        street: document.getElementById("pS").value.trim(),
        city: document.getElementById("pCi").value.trim(),
        state: document.getElementById("pSt").value.trim(),
        pincode: document.getElementById("pPn").value.trim(),
      },
    });
    user = r.user;
    renderDD();
    toast("Saved!", "success");
  } catch (e) {
    toast(e.message, "error");
  }
  hideLoad();
}

async function pgMyOrders(c) {
  if (!user) {
    toast("Please login to view orders", "warning");
    nav("login");
    return;
  }
  showLoad();
  try {
    const r = await api("/orders/my-orders");
    c.innerHTML = `<div class="dashboard-page"><h2><i class="fas fa-box"></i> My Orders</h2>
    ${
      !r.orders.length
        ? '<div class="empty-state"><div class="empty-icon"><i class="fas fa-box-open"></i></div><h3>No orders yet</h3><p>Your order history will appear here.</p><button class="btn btn-green btn-lg" onclick="nav(\'shop\')"><i class="fas fa-shopping-bag"></i> Start Shopping</button></div>'
        : r.orders
            .map((o) => {
              const canCancel = ["placed", "confirmed"].includes(o.orderStatus);
              return `<div class="order-card"><div class="order-card-head"><div><strong>#${o.orderNumber}</strong><span style="margin-left:10px;font-size:12px;color:var(--text-muted)">${new Date(o.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span></div><span class="status-badge status-${o.orderStatus}">${o.orderStatus.toUpperCase()}</span></div><div class="order-card-body">${o.items.map((i) => `<div class="order-item-row"><img src="${i.productImage || "https://via.placeholder.com/56"}" onerror="this.src='https://via.placeholder.com/56'"><div style="flex:1"><strong style="font-size:14px">${i.productName}</strong><p style="font-size:12px;color:var(--text-muted)">Qty: ${i.quantity} × ₹${i.price}</p></div><strong>₹${i.price * i.quantity}</strong></div>`).join("")}</div><div class="order-card-foot"><strong style="font-size:17px;color:var(--primary-dark)">Total: ₹${o.totalAmount}</strong><div style="display:flex;gap:8px"><button class="btn btn-sm btn-green" onclick="nav('order-detail','${o._id}')">Details</button>${canCancel ? `<button class="btn btn-sm btn-danger" onclick="cancelOrd('${o._id}')">Cancel</button>` : `<span style="font-size:11px;color:var(--text-muted);padding:8px">${["shipped", "processing"].includes(o.orderStatus) ? "Cannot cancel — already " + o.orderStatus : ""}</span>`}</div></div></div>`;
            })
            .join("")
    }</div>`;
  } catch (e) {
    c.innerHTML = `<div class="empty-state"><h3>Error</h3><p>${e.message}</p></div>`;
  }
  hideLoad();
}
async function cancelOrd(id) {
  if (!confirm("Cancel this order?")) return;
  showLoad();
  try {
    await api(`/orders/${id}/cancel`, "PUT", {
      reason: "Cancelled by customer",
    });
    toast("Cancelled", "success");
    nav("my-orders");
  } catch (e) {
    toast(e.message, "error");
  }
  hideLoad();
}

async function pgOrderDetail(c, oid) {
  showLoad();
  try {
    const r = await api(`/orders/${oid}`),
      o = r.order;
    c.innerHTML = `<div class="dashboard-page"><button class="btn btn-ghost btn-sm" style="margin-bottom:20px" onclick="nav('my-orders')"><i class="fas fa-arrow-left"></i> Back to Orders</button><div class="order-detail-section"><h3><i class="fas fa-receipt"></i> Order #${o.orderNumber}</h3><div class="info-grid"><div class="info-box"><label>Date</label><p>${new Date(o.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p></div><div class="info-box"><label>Status</label><p><span class="status-badge status-${o.orderStatus}">${o.orderStatus.toUpperCase()}</span></p></div><div class="info-box"><label>Payment</label><p>Cash on Delivery</p></div><div class="info-box"><label>Total</label><p style="font-size:20px;color:var(--primary-dark)">₹${o.totalAmount}</p></div></div></div><div class="order-detail-section"><h3><i class="fas fa-map-marker-alt"></i> Shipping</h3><div class="info-grid"><div class="info-box"><label>Name</label><p>${o.shippingAddress?.fullName || ""}</p></div><div class="info-box"><label>Phone</label><p>${o.shippingAddress?.phone || ""}</p></div><div class="info-box" style="grid-column:1/-1"><label>Address</label><p>${[o.shippingAddress?.street, o.shippingAddress?.city, o.shippingAddress?.state, o.shippingAddress?.pincode].filter(Boolean).join(", ")}</p></div></div></div><div class="order-detail-section"><h3><i class="fas fa-box"></i> Items</h3>${o.items.map((i) => `<div class="order-item-row"><img src="${i.productImage || "https://via.placeholder.com/56"}" onerror="this.src='https://via.placeholder.com/56'"><div style="flex:1"><strong>${i.productName}</strong><p style="font-size:12px;color:var(--text-muted)">Qty: ${i.quantity} × ₹${i.price}</p></div><strong>₹${i.price * i.quantity}</strong></div>`).join("")}<div style="display:flex;justify-content:space-between;padding:14px 0;font-size:22px;font-weight:800;color:var(--primary-dark);border-top:2px solid var(--border);margin-top:12px"><span>Total</span><span>₹${o.totalAmount}</span></div></div></div>`;
  } catch (e) {
    c.innerHTML = `<div class="empty-state"><h3>Error</h3><p>${e.message}</p></div>`;
  }
  hideLoad();
}

// ===== SUPPLIER =====
async function pgSupplier(c) {
  if (!user || user.role !== "supplier") {
    nav("login");
    return;
  }
  showLoad();
  try {
    const [sr, pr, or] = await Promise.all([
      api("/supplier/dashboard"),
      api("/supplier/products"),
      api("/supplier/orders"),
    ]);
    const st = sr.stats;
    window._sp = pr.products;
    window._so = or.orders;
    c.innerHTML = `<div class="dashboard-page"><h2><i class="fas fa-store"></i> Supplier Dashboard</h2><p class="dash-subtitle">${user.fullName}${user.companyName ? " | " + user.companyName : ""}</p><div class="dash-stats">${[
      { i: "box", bg: "var(--primary)", n: st.totalProducts, t: "Products" },
      {
        i: "shopping-bag",
        bg: "var(--secondary)",
        n: st.totalOrders,
        t: "Orders",
      },
      { i: "clock", bg: "#e53935", n: st.pendingOrders, t: "Pending" },
      {
        i: "check-circle",
        bg: "var(--accent)",
        n: st.completedOrders,
        t: "Completed",
      },
      {
        i: "rupee-sign",
        bg: "#7b1fa2",
        n: "₹" + (st.totalRevenue || 0).toLocaleString(),
        t: "Revenue",
      },
      {
        i: "exclamation-triangle",
        bg: "#ff9800",
        n: st.outOfStock || 0,
        t: "Out of Stock",
      },
    ]
      .map(
        (s) =>
          `<div class="dash-stat"><div class="stat-icon" style="background:${s.bg}"><i class="fas fa-${s.i}"></i></div><div class="stat-data"><h4>${s.n}</h4><p>${s.t}</p></div></div>`,
      )
      .join(
        "",
      )}</div><div class="dash-tabs"><button class="dash-tab active" onclick="sTab('orders',this)">Orders</button><button class="dash-tab" onclick="sTab('products',this)">Products</button><button class="dash-tab" onclick="sTab('add',this)">Add Product</button></div><div id="sTC">${sOrders(or.orders)}</div></div>`;
  } catch (e) {
    c.innerHTML = `<div class="empty-state"><h3>Error</h3><p>${e.message}</p><button class="btn btn-green" onclick="nav('supplier-dashboard')">Retry</button></div>`;
  }
  hideLoad();
}

function sTab(t, btn) {
  document
    .querySelectorAll(".dash-tab")
    .forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  const el = document.getElementById("sTC");
  if (t === "orders") el.innerHTML = sOrders(window._so || []);
  else if (t === "products") el.innerHTML = sProds(window._sp || []);
  else el.innerHTML = addPF();
}

function statusDD(current, id, fn) {
  const t = {
    placed: ["confirmed", "cancelled"],
    confirmed: ["processing", "cancelled"],
    processing: ["shipped", "cancelled"],
    shipped: ["delivered"],
    delivered: [],
    cancelled: [],
  };
  const a = t[current] || [];
  if (!a.length)
    return `<span style="font-size:11px;color:var(--text-muted)">${current} (final)</span>`;
  return `<select onchange="${fn}('${id}',this.value)" style="padding:6px;border-radius:6px;border:1px solid var(--border);font-size:11px"><option value="" disabled selected>Change...</option>${a.map((s) => `<option value="${s}">${s.charAt(0).toUpperCase() + s.slice(1)}</option>`).join("")}</select>`;
}

function sOrders(orders) {
  if (!orders.length)
    return '<div class="empty-state"><h3>No orders</h3></div>';
  return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Order</th><th>Customer</th><th>Address</th><th>Items</th><th>Amount</th><th>Status</th><th>Date</th><th>Action</th></tr></thead><tbody>${orders.map((o) => `<tr><td><strong style="font-size:11px">${o.orderNumber}</strong></td><td><strong>${o.customerDetails?.fullName || o.customer?.fullName || "N/A"}</strong><br><small style="color:var(--text-muted)">📧${o.customerDetails?.email || o.customer?.email || ""}<br>📱${o.customerDetails?.phone || o.customer?.phone || ""}${o.customer?.farmSize ? "<br>🌾" + o.customer.farmSize : ""}${o.customer?.cropTypes ? "<br>🌱" + o.customer.cropTypes : ""}</small></td><td><small>${o.shippingAddress?.street || ""}<br>${o.shippingAddress?.city || ""}, ${o.shippingAddress?.state || ""}<br>PIN:${o.shippingAddress?.pincode || ""}<br>📱${o.shippingAddress?.phone || ""}</small></td><td>${o.items.map((i) => `<small>${i.productName} ×${i.quantity}</small><br>`).join("")}</td><td><strong>₹${o.myRevenue || 0}</strong></td><td><span class="status-badge status-${o.orderStatus}">${o.orderStatus.toUpperCase()}</span></td><td><small>${new Date(o.createdAt).toLocaleDateString("en-IN")}</small></td><td>${statusDD(o.orderStatus, o._id, "updSO")}</td></tr>`).join("")}</tbody></table></div>`;
}

async function updSO(id, st) {
  try {
    await api(`/supplier/orders/${id}/status`, "PUT", { status: st });
    toast("Updated", "success");
    const or = await api("/supplier/orders");
    window._so = or.orders;
    document.getElementById("sTC").innerHTML = sOrders(or.orders);
  } catch (e) {
    toast(e.message, "error");
  }
}

function sProds(products) {
  if (!products.length)
    return '<div class="empty-state"><h3>No products</h3></div>';
  return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Rating</th><th>Actions</th></tr></thead><tbody>${products.map((p) => `<tr><td><div style="display:flex;align-items:center;gap:10px"><img src="${p.images?.[0] || "https://via.placeholder.com/40"}" style="width:44px;height:44px;border-radius:10px;object-fit:cover" onerror="this.src='https://via.placeholder.com/40'"><strong style="font-size:13px">${p.name}</strong></div></td><td>${p.category}</td><td><div class="inline-edit"><input type="number" value="${p.price}" id="sp-${p._id}" style="width:80px"><button class="edit-save-btn" onclick="updSP('${p._id}','price')">Save</button></div></td><td><div class="inline-edit"><input type="number" value="${p.stock}" id="ss-${p._id}" style="width:80px">${p.stock <= 0 ? '<span style="color:#e53935;font-size:10px;font-weight:700"></span>' : ""}<button class="edit-save-btn" onclick="updSP('${p._id}','stock')">Restock</button></div></td><td>${(p.ratings?.average || 0).toFixed(1)}⭐</td><td style="white-space:nowrap"><button class="btn btn-sm btn-outline-green" onclick="editProd('${p._id}')"><i class="fas fa-edit"></i></button> <button class="btn btn-sm btn-danger" onclick="delProd('${p._id}')"><i class="fas fa-trash"></i></button></td></tr>`).join("")}</tbody></table></div>`;
}

async function updSP(id, f) {
  showLoad();
  try {
    const d = {};
    if (f === "price")
      d.price = Number(document.getElementById(`sp-${id}`).value);
    if (f === "stock")
      d.stock = Number(document.getElementById(`ss-${id}`).value);
    await api(`/products/${id}`, "PUT", d);
    toast(`${f} updated!`, "success");
    const pr = await api("/supplier/products");
    window._sp = pr.products;
    document.getElementById("sTC").innerHTML = sProds(pr.products);
  } catch (e) {
    toast(e.message, "error");
  }
  hideLoad();
}

function editProd(pid) {
  const p = window._sp.find((x) => x._id === pid);
  if (!p) return;
  const m = document.createElement("div");
  m.className = "modal-overlay";
  m.onclick = (e) => {
    if (e.target === m) m.remove();
  };
  m.innerHTML = `<div class="modal-box"><h3><i class="fas fa-edit"></i> Edit Product</h3><div class="form-grid"><div class="form-group"><label>Name</label><input type="text" id="ep-n" value="${p.name}"></div><div class="form-group"><label>Category</label><select id="ep-c">${["seeds", "tools", "fertilizers", "pesticides", "equipment", "irrigation"].map((c) => `<option value="${c}" ${p.category === c ? "selected" : ""}>${c}</option>`).join("")}</select></div><div class="form-group"><label>Price</label><input type="number" id="ep-p" value="${p.price}"></div><div class="form-group"><label>Original Price</label><input type="number" id="ep-op" value="${p.originalPrice || ""}"></div><div class="form-group"><label>Stock</label><input type="number" id="ep-s" value="${p.stock}"></div><div class="form-group"><label>Brand</label><input type="text" id="ep-b" value="${p.brand || ""}"></div><div class="form-group"><label>Weight</label><input type="text" id="ep-w" value="${p.weight || ""}"></div><div class="form-group"><label>Image URL</label><input type="text" id="ep-i" value="${p.images?.[0] || ""}"></div><div class="form-group full-width"><label>Description</label><textarea id="ep-d" style="height:100px">${p.description}</textarea></div><div class="form-group"><label>Featured</label><select id="ep-f"><option value="false" ${!p.isFeatured ? "selected" : ""}>No</option><option value="true" ${p.isFeatured ? "selected" : ""}>Yes</option></select></div></div><div style="display:flex;gap:12px;margin-top:20px"><button class="btn btn-green" onclick="saveEP('${pid}')"><i class="fas fa-save"></i> Save</button><button class="btn btn-ghost" onclick="this.closest('.modal-overlay').remove()">Cancel</button></div></div>`;
  document.body.appendChild(m);
}

async function saveEP(pid) {
  showLoad();
  try {
    await api(`/products/${pid}`, "PUT", {
      name: document.getElementById("ep-n").value.trim(),
      category: document.getElementById("ep-c").value,
      price: Number(document.getElementById("ep-p").value),
      originalPrice:
        Number(document.getElementById("ep-op").value) || undefined,
      stock: Number(document.getElementById("ep-s").value),
      brand: document.getElementById("ep-b").value.trim(),
      weight: document.getElementById("ep-w").value.trim(),
      images: [document.getElementById("ep-i").value.trim()].filter(Boolean),
      description: document.getElementById("ep-d").value.trim(),
      isFeatured: document.getElementById("ep-f").value === "true",
    });
    document.querySelector(".modal-overlay")?.remove();
    toast("Updated!", "success");
    nav("supplier-dashboard");
  } catch (e) {
    toast(e.message, "error");
  }
  hideLoad();
}

function addPF() {
  return `
  <div style="background:var(--bg-card);padding:32px;border-radius:var(--radius);
              box-shadow:var(--shadow-sm);border:1px solid var(--border-light)">
      <h3 style="margin-bottom:22px;color:var(--primary-dark);font-weight:800">
          <i class="fas fa-plus-circle"></i> Add New Product
      </h3>

      <div style="background:#e8f5e9;border:1px solid var(--primary-light);
                  border-radius:var(--radius-sm);padding:14px 18px;margin-bottom:20px;
                  display:flex;align-items:center;gap:10px;">
          <i class="fas fa-info-circle" style="color:var(--primary);font-size:18px"></i>
          <div>
              <strong style="color:var(--primary-dark);font-size:14px">Adding Product Image</strong>
              <p style="font-size:12px;color:var(--text-secondary);margin-top:2px">
                  Upload your image to 
                  <a href="https://imgbb.com" target="_blank" style="color:var(--primary)">imgbb.com</a> or 
                  <a href="https://imgur.com" target="_blank" style="color:var(--primary)">imgur.com</a> 
                  (free) and paste the URL below
              </p>
          </div>
      </div>

      <div class="form-grid">
          <div class="form-group">
              <label>Product Name *</label>
              <input type="text" id="npN" placeholder="Enter product name">
          </div>
          <div class="form-group">
              <label>Category *</label>
              <select id="npC">
                  <option value="seeds">Seeds</option>
                  <option value="tools">Tools</option>
                  <option value="fertilizers">Fertilizers</option>
                  <option value="pesticides">Pesticides</option>
                  <option value="equipment">Equipment</option>
                  <option value="irrigation">Irrigation</option>
              </select>
          </div>
          <div class="form-group">
              <label>Selling Price (₹) *</label>
              <input type="number" id="npP" placeholder="e.g. 250">
          </div>
          <div class="form-group">
              <label>Original Price (₹)</label>
              <input type="number" id="npOP" placeholder="MRP optional">
          </div>
          <div class="form-group">
              <label>Stock *</label>
              <input type="number" id="npS" placeholder="e.g. 100">
          </div>
          <div class="form-group">
              <label>Brand</label>
              <input type="text" id="npB" placeholder="Brand name">
          </div>
          <div class="form-group">
              <label>Weight / Unit</label>
              <input type="text" id="npW" placeholder="e.g. 1kg, 500ml">
          </div>
          <div class="form-group">
              <label>Tags (comma separated)</label>
              <input type="text" id="npT" placeholder="organic, seeds, wheat">
          </div>
          <div class="form-group full-width">
              <label>Description *</label>
              <textarea id="npD" style="height:120px"
                  placeholder="Describe the product in detail..."></textarea>
          </div>
          <div class="form-group full-width">
              <label>Image URL</label>
              <input type="text" id="npI"
                  placeholder="https://i.ibb.co/xxx/image.jpg"
                  oninput="prevNpImg(this.value)">
              <div id="npImgPrev" style="margin-top:10px;display:none">
                  <img id="npImgPrevImg" src="" alt="Preview"
                      style="width:100%;max-height:200px;object-fit:cover;
                             border-radius:var(--radius-sm);border:1px solid var(--border)"
                      onerror="document.getElementById('npImgPrev').style.display='none'">
              </div>
          </div>
      </div>

      <div style="margin-top:24px;display:flex;gap:12px">
          <button class="btn btn-green btn-lg" onclick="doAddP()">
              <i class="fas fa-plus"></i> Add Product
          </button>
      </div>
  </div>`;
}

// Live preview for image URL in add form
function prevNpImg(url) {
  const prev = document.getElementById('npImgPrev');
  const img = document.getElementById('npImgPrevImg');
  if (url && url.trim()) {
    prev.style.display = 'block';
    img.src = url.trim();
  } else {
    prev.style.display = 'none';
  }
}

// doAddP function - uses URL input
async function doAddP() {
  const name = document.getElementById('npN').value.trim();
  const desc = document.getElementById('npD').value.trim();
  const price = Number(document.getElementById('npP').value);
  const stock = Number(document.getElementById('npS').value);
  const imgUrl = document.getElementById('npI').value.trim();

  if (!name || !desc || !price || !stock) {
    toast('Fill all required fields', 'warning');
    return;
  }

  const data = {
    name,
    description: desc,
    price,
    originalPrice: Number(document.getElementById('npOP').value) || undefined,
    category: document.getElementById('npC').value,
    stock,
    brand: document.getElementById('npB').value.trim(),
    weight: document.getElementById('npW').value.trim(),
    images: imgUrl ? [imgUrl] : [],
    tags: document.getElementById('npT').value
          .split(',').map(t => t.trim()).filter(Boolean)
  };

  showLoad();
  try {
    await api('/products', 'POST', data);
    toast('Product added!', 'success');
    nav('supplier-dashboard');
  } catch (e) {
    toast(e.message, 'error');
  }
  hideLoad();
}

async function doAddP() {
  const d = {
    name: document.getElementById("npN").value.trim(),
    description: document.getElementById("npD").value.trim(),
    price: Number(document.getElementById("npP").value),
    originalPrice: Number(document.getElementById("npOP").value) || undefined,
    category: document.getElementById("npC").value,
    stock: Number(document.getElementById("npS").value),
    brand: document.getElementById("npB").value.trim(),
    weight: document.getElementById("npW").value.trim(),
    images: [document.getElementById("npI").value.trim()].filter(Boolean),
    tags: document
      .getElementById("npT")
      .value.split(",")
      .map((t) => t.trim())
      .filter(Boolean),
  };
  if (!d.name || !d.description || !d.price || d.stock === undefined) {
    toast("Fill required fields", "warning");
    return;
  }
  showLoad();
  try {
    await api("/products", "POST", d);
    toast("Added!", "success");
    nav("supplier-dashboard");
  } catch (e) {
    toast(e.message, "error");
  }
  hideLoad();
}
async function delProd(id) {
  if (
    !confirm(
      "Delete this product permanently? It will be removed from the website and all dashboards.",
    )
  )
    return;
  showLoad();
  try {
    await api(`/products/${id}`, "DELETE");
    toast("Product permanently deleted", "success");
    nav("supplier-dashboard");
  } catch (e) {
    toast(e.message, "error");
  }
  hideLoad();
}

// ===== ADMIN =====
async function pgAdmin(c) {
  if (!user || user.role !== "admin") {
    nav("login");
    return;
  }
  showLoad();
  try {
    const [dr, ur, or, pr, mr] = await Promise.all([
      api("/admin/dashboard"),
      api("/admin/users"),
      api("/admin/orders"),
      api("/admin/products"),
      api("/admin/messages"),
    ]);
    const st = dr.stats;
    window._ao = or.orders;
    window._au = ur.users;
    window._ap = pr.products;
    window._am = mr.messages;
    c.innerHTML = `<div class="dashboard-page"><h2><i class="fas fa-tachometer-alt"></i> Admin Dashboard</h2><div class="dash-stats">${[
      { i: "users", bg: "var(--primary)", n: st.totalUsers, t: "Users" },
      { i: "user", bg: "#2196f3", n: st.totalCustomers, t: "Customers" },
      { i: "store", bg: "#9c27b0", n: st.totalSuppliers, t: "Suppliers" },
      { i: "box", bg: "var(--secondary)", n: st.totalProducts, t: "Products" },
      { i: "shopping-bag", bg: "#e53935", n: st.totalOrders, t: "Orders" },
      {
        i: "rupee-sign",
        bg: "var(--accent)",
        n: "₹" + (st.totalRevenue || 0).toLocaleString(),
        t: "Revenue",
      },
      {
        i: "envelope",
        bg: "#ff9800",
        n: st.unreadMessages || 0,
        t: "New Messages",
      },
    ]
      .map(
        (s) =>
          `<div class="dash-stat"><div class="stat-icon" style="background:${s.bg}"><i class="fas fa-${s.i}"></i></div><div class="stat-data"><h4>${s.n}</h4><p>${s.t}</p></div></div>`,
      )
      .join(
        "",
      )}</div><div class="dash-tabs"><button class="dash-tab active" onclick="aTab('orders',this)">Orders</button><button class="dash-tab" onclick="aTab('users',this)">Users</button><button class="dash-tab" onclick="aTab('products',this)">Products</button><button class="dash-tab" onclick="aTab('messages',this)">Messages ${st.unreadMessages ? `<span style="background:#e53935;color:white;border-radius:50%;padding:2px 7px;font-size:10px;margin-left:4px">${st.unreadMessages}</span>` : ""}</button></div><div id="aTC">${aOrders(or.orders)}</div></div>`;
  } catch (e) {
    c.innerHTML = `<div class="empty-state"><h3>Error</h3><p>${e.message}</p><button class="btn btn-green" onclick="nav('admin-dashboard')">Retry</button></div>`;
  }
  hideLoad();
}

function aTab(t, btn) {
  document
    .querySelectorAll(".dash-tab")
    .forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  const el = document.getElementById("aTC");
  if (t === "orders") el.innerHTML = aOrders(window._ao || []);
  else if (t === "users") el.innerHTML = aUsers(window._au || []);
  else if (t === "products") el.innerHTML = aProds(window._ap || []);
  else el.innerHTML = aMsgs(window._am || []);
}

function aOrders(orders) {
  if (!orders.length)
    return '<div class="empty-state"><h3>No orders</h3></div>';
  return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Order</th><th>Customer</th><th>Address</th><th>Items</th><th>Total</th><th>Status</th><th>Date</th><th>Action</th></tr></thead><tbody>${orders.map((o) => `<tr><td><strong style="font-size:11px">${o.orderNumber}</strong></td><td><strong>${o.customerDetails?.fullName || o.customer?.fullName || "N/A"}</strong><br><small style="color:var(--text-muted)">📧${o.customerDetails?.email || o.customer?.email || ""}<br>📱${o.customerDetails?.phone || o.customer?.phone || ""}${o.customer?.farmSize ? "<br>🌾" + o.customer.farmSize : ""}${o.customer?.cropTypes ? "<br>🌱" + o.customer.cropTypes : ""}</small></td><td><small>${o.shippingAddress?.street || ""}<br>${o.shippingAddress?.city || ""}, ${o.shippingAddress?.state || ""}<br>PIN:${o.shippingAddress?.pincode || ""}<br>📱${o.shippingAddress?.phone || ""}</small></td><td>${o.items.map((i) => `<small>${i.productName} ×${i.quantity}</small><br>`).join("")}</td><td><strong>₹${o.totalAmount}</strong></td><td><span class="status-badge status-${o.orderStatus}">${o.orderStatus.toUpperCase()}</span></td><td><small>${new Date(o.createdAt).toLocaleDateString("en-IN")}</small></td><td>${statusDD(o.orderStatus, o._id, "updAO")}</td></tr>`).join("")}</tbody></table></div>`;
}

async function updAO(id, st) {
  try {
    await api(`/admin/orders/${id}/status`, "PUT", { status: st });
    toast("Updated", "success");
    const or = await api("/admin/orders");
    window._ao = or.orders;
    document.getElementById("aTC").innerHTML = aOrders(or.orders);
  } catch (e) {
    toast(e.message, "error");
  }
}

function aUsers(users) {
  return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Address</th><th>Details</th><th>Status</th><th>Action</th></tr></thead><tbody>${users.map((u) => `<tr><td><strong>${u.fullName}</strong></td><td style="font-size:12px">${u.email}</td><td>${u.phone}</td><td><span class="status-badge status-${u.role === "admin" ? "delivered" : u.role === "supplier" ? "shipped" : "confirmed"}">${u.role.toUpperCase()}</span></td><td><small>${u.address?.street ? u.address.street + "<br>" : ""}${u.address?.city || ""} ${u.address?.state || ""} ${u.address?.pincode || ""}</small></td><td><small>${u.companyName ? "🏢" + u.companyName + "<br>" : ""}${u.farmSize ? "🌾" + u.farmSize + "<br>" : ""}${u.cropTypes ? "🌱" + u.cropTypes : ""}</small></td><td><span class="status-badge status-${u.isActive ? "delivered" : "cancelled"}">${u.isActive ? "ACTIVE" : "INACTIVE"}</span></td><td><button class="btn btn-sm ${u.isActive ? "btn-danger" : "btn-green"}" onclick="togUser('${u._id}')">${u.isActive ? "Deactivate" : "Activate"}</button></td></tr>`).join("")}</tbody></table></div>`;
}
async function togUser(id) {
  showLoad();
  try {
    await api(`/admin/users/${id}/toggle`, "PUT");
    toast("Updated", "success");
    nav("admin-dashboard");
  } catch (e) {
    toast(e.message, "error");
  }
  hideLoad();
}

function aProds(products) {
  return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Supplier</th><th>Actions</th></tr></thead><tbody>${products.map((p) => `<tr><td><div style="display:flex;align-items:center;gap:10px"><img src="${p.images?.[0] || "https://via.placeholder.com/40"}" style="width:44px;height:44px;border-radius:10px;object-fit:cover" onerror="this.src='https://via.placeholder.com/40'"><strong style="font-size:13px">${p.name}</strong></div></td><td>${p.category}</td><td><div class="inline-edit"><input type="number" value="${p.price}" id="ap-${p._id}" style="width:80px"><button class="edit-save-btn" onclick="updAP('${p._id}','price')">Save</button></div></td><td><div class="inline-edit"><input type="number" value="${p.stock}" id="as-${p._id}" style="width:80px"><button class="edit-save-btn" onclick="updAP('${p._id}','stock')">Save</button></div></td><td>${p.supplier?.companyName || p.supplier?.fullName || "N/A"}</td><td style="white-space:nowrap"><button class="btn btn-sm btn-outline-green" onclick="aEditProd('${p._id}')"><i class="fas fa-edit"></i></button> <button class="btn btn-sm btn-danger" onclick="aDelProd('${p._id}')"><i class="fas fa-trash"></i></button></td></tr>`).join("")}</tbody></table></div>`;
}

async function updAP(id, f) {
  showLoad();
  try {
    const d = {};
    if (f === "price")
      d.price = Number(document.getElementById(`ap-${id}`).value);
    if (f === "stock")
      d.stock = Number(document.getElementById(`as-${id}`).value);
    await api(`/admin/products/${id}`, "PUT", d);
    toast("Updated!", "success");
    const pr = await api("/admin/products");
    window._ap = pr.products;
    document.getElementById("aTC").innerHTML = aProds(pr.products);
  } catch (e) {
    toast(e.message, "error");
  }
  hideLoad();
}

function aEditProd(pid) {
  const p = window._ap.find((x) => x._id === pid);
  if (!p) return;
  const m = document.createElement("div");
  m.className = "modal-overlay";
  m.onclick = (e) => {
    if (e.target === m) m.remove();
  };
  m.innerHTML = `<div class="modal-box"><h3><i class="fas fa-edit"></i> Edit (Admin)</h3><div class="form-grid"><div class="form-group"><label>Name</label><input type="text" id="aep-n" value="${p.name}"></div><div class="form-group"><label>Category</label><select id="aep-c">${["seeds", "tools", "fertilizers", "pesticides", "equipment", "irrigation"].map((c) => `<option value="${c}" ${p.category === c ? "selected" : ""}>${c}</option>`).join("")}</select></div><div class="form-group"><label>Price</label><input type="number" id="aep-p" value="${p.price}"></div><div class="form-group"><label>Original Price</label><input type="number" id="aep-op" value="${p.originalPrice || ""}"></div><div class="form-group"><label>Stock</label><input type="number" id="aep-s" value="${p.stock}"></div><div class="form-group"><label>Brand</label><input type="text" id="aep-b" value="${p.brand || ""}"></div><div class="form-group"><label>Image</label><input type="text" id="aep-i" value="${p.images?.[0] || ""}"></div><div class="form-group full-width"><label>Description</label><textarea id="aep-d" style="height:100px">${p.description}</textarea></div><div class="form-group"><label>Featured</label><select id="aep-f"><option value="false" ${!p.isFeatured ? "selected" : ""}>No</option><option value="true" ${p.isFeatured ? "selected" : ""}>Yes</option></select></div><div class="form-group"><label>Active</label><select id="aep-a"><option value="true" ${p.isActive !== false ? "selected" : ""}>Yes</option><option value="false" ${p.isActive === false ? "selected" : ""}>No</option></select></div></div><div style="display:flex;gap:12px;margin-top:20px"><button class="btn btn-green" onclick="saveAEP('${pid}')"><i class="fas fa-save"></i> Save</button><button class="btn btn-ghost" onclick="this.closest('.modal-overlay').remove()">Cancel</button></div></div>`;
  document.body.appendChild(m);
}

async function saveAEP(pid) {
  showLoad();
  try {
    await api(`/admin/products/${pid}`, "PUT", {
      name: document.getElementById("aep-n").value.trim(),
      category: document.getElementById("aep-c").value,
      price: Number(document.getElementById("aep-p").value),
      originalPrice:
        Number(document.getElementById("aep-op").value) || undefined,
      stock: Number(document.getElementById("aep-s").value),
      brand: document.getElementById("aep-b").value.trim(),
      images: [document.getElementById("aep-i").value.trim()].filter(Boolean),
      description: document.getElementById("aep-d").value.trim(),
      isFeatured: document.getElementById("aep-f").value === "true",
      isActive: document.getElementById("aep-a").value === "true",
    });
    document.querySelector(".modal-overlay")?.remove();
    toast("Updated!", "success");
    nav("admin-dashboard");
  } catch (e) {
    toast(e.message, "error");
  }
  hideLoad();
}

async function aDelProd(id) {
  if (
    !confirm(
      "PERMANENTLY delete this product? It will be removed from everywhere - website, admin, supplier dashboard.",
    )
  )
    return;
  showLoad();
  try {
    await api(`/admin/products/${id}`, "DELETE");
    toast("Product permanently deleted from everywhere", "success");
    const pr = await api("/admin/products");
    window._ap = pr.products;
    document.getElementById("aTC").innerHTML = aProds(pr.products);
  } catch (e) {
    toast(e.message, "error");
  }
  hideLoad();
}

function aMsgs(messages) {
  if (!messages.length)
    return '<div class="empty-state"><div class="empty-icon"><i class="fas fa-envelope-open"></i></div><h3>No Messages</h3><p>Contact form submissions appear here.</p></div>';
  return `<div style="display:grid;gap:14px">${messages.map((m) => `<div style="background:var(--bg-card);padding:20px;border-radius:var(--radius);box-shadow:var(--shadow-sm);border:1px solid ${m.isRead ? "var(--border-light)" : "var(--primary-light)"};${m.isRead ? "" : "border-left:4px solid var(--primary)"}"><div style="display:flex;justify-content:space-between;align-items:start;flex-wrap:wrap;gap:10px"><div><strong style="font-size:16px">${m.name}</strong>${!m.isRead ? ' <span style="background:var(--primary);color:white;padding:2px 8px;border-radius:20px;font-size:10px;font-weight:700">NEW</span>' : ""}<br><small style="color:var(--text-muted)">📧 ${m.email}${m.phone ? " | 📱" + m.phone : ""}</small><br><small style="color:var(--text-muted)">📅 ${new Date(m.createdAt).toLocaleString("en-IN")}</small></div><div style="display:flex;gap:6px">${!m.isRead ? `<button class="btn btn-sm btn-green" onclick="markRead('${m._id}')"><i class="fas fa-check"></i></button>` : ""}<button class="btn btn-sm btn-danger" onclick="delMsg('${m._id}')"><i class="fas fa-trash"></i></button></div></div><div style="margin-top:12px;padding:12px;background:var(--bg);border-radius:8px"><p style="font-size:13px;font-weight:600;color:var(--primary-dark);margin-bottom:6px">${m.subject || "General Inquiry"}</p><p style="font-size:14px;color:var(--text-secondary);line-height:1.7">${m.message}</p></div></div>`).join("")}</div>`;
}

async function markRead(id) {
  try {
    await api(`/admin/messages/${id}/read`, "PUT");
    toast("Done", "success");
    const mr = await api("/admin/messages");
    window._am = mr.messages;
    document.getElementById("aTC").innerHTML = aMsgs(mr.messages);
  } catch (e) {
    toast(e.message, "error");
  }
}
async function delMsg(id) {
  if (!confirm("Delete this message?")) return;
  try {
    await api(`/admin/messages/${id}`, "DELETE");
    toast("Deleted", "success");
    const mr = await api("/admin/messages");
    window._am = mr.messages;
    document.getElementById("aTC").innerHTML = aMsgs(mr.messages);
  } catch (e) {
    toast(e.message, "error");
  }
}

function pgAbout(c) {
  c.innerHTML = `<div class="about-page"><div class="about-hero"><h1>About AgriMart</h1><p>Empowering Indian farmers with quality supplies since 2020.</p></div><div class="about-grid"><div class="about-card"><h3><i class="fas fa-bullseye" style="color:var(--primary)"></i> Mission</h3><p>Bridge the gap between farmers and suppliers with a trusted marketplace.</p></div><div class="about-card"><h3><i class="fas fa-eye" style="color:var(--secondary)"></i> Vision</h3><p>Become India's largest agriculture e-commerce platform.</p></div><div class="about-card"><h3><i class="fas fa-heart" style="color:#e53935"></i> Why Us</h3><p>Farmers face challenges accessing quality supplies. We connect them directly with suppliers.</p></div><div class="about-card"><h3><i class="fas fa-check-double" style="color:var(--accent)"></i> Offerings</h3><ul class="feature-list"><li><i class="fas fa-check"></i>Certified seeds</li><li><i class="fas fa-check"></i>Durable tools</li><li><i class="fas fa-check"></i>Organic fertilizers</li><li><i class="fas fa-check"></i>Free delivery ₹500+</li><li><i class="fas fa-check"></i>24/7 support</li></ul></div></div></div>`;
}

function pgContact(c) {
  c.innerHTML = `<div class="contact-page"><h2><i class="fas fa-headset"></i> Contact Us</h2><div class="contact-grid"><div>${[
    { i: "map-marker-alt", t: "Address", d: "123 Agri Road, New Delhi" },
    { i: "phone-alt", t: "Phone", d: "+91 98765 43210" },
    { i: "envelope", t: "Email", d: "support@agrimart.com" },
    { i: "clock", t: "Hours", d: "Mon-Sat 9AM-7PM" },
  ]
    .map(
      (x) =>
        `<div class="contact-card"><div class="c-icon"><i class="fas fa-${x.i}"></i></div><div><h4 style="font-weight:700;margin-bottom:2px">${x.t}</h4><p style="font-size:14px;color:var(--text-secondary)">${x.d}</p></div></div>`,
    )
    .join(
      "",
    )}</div><div class="contact-form-card"><h3 style="margin-bottom:20px">Send Message</h3><div class="form-group"><label>Name *</label><input type="text" id="cN"></div><div class="form-group"><label>Email *</label><input type="email" id="cE"></div><div class="form-group"><label>Phone</label><input type="tel" id="cPh"></div><div class="form-group"><label>Subject</label><input type="text" id="cS"></div><div class="form-group"><label>Message *</label><textarea id="cM" style="height:120px"></textarea></div><button class="btn btn-green btn-lg" onclick="sendContact()"><i class="fas fa-paper-plane"></i> Send</button></div></div></div>`;
}
async function sendContact() {
  const n = document.getElementById("cN").value.trim(),
    e = document.getElementById("cE").value.trim(),
    ph = document.getElementById("cPh").value.trim(),
    s = document.getElementById("cS").value.trim(),
    m = document.getElementById("cM").value.trim();
  if (!n || !e || !m) {
    toast("Fill required fields", "warning");
    return;
  }
  if (m.length < 10) {
    toast("Message too short", "warning");
    return;
  }
  showLoad();
  try {
    await api("/contact", "POST", {
      name: n,
      email: e,
      phone: ph,
      subject: s,
      message: m,
    });
    toast("Message sent! We'll reply soon.", "success");
    document.getElementById("cN").value = "";
    document.getElementById("cE").value = "";
    document.getElementById("cPh").value = "";
    document.getElementById("cS").value = "";
    document.getElementById("cM").value = "";
  } catch (e) {
    toast(e.message, "error");
  }
  hideLoad();
}
