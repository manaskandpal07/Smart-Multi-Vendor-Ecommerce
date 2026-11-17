import React, { useEffect, useMemo, useState } from "react";
import api from "./services/api";

const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

export default function App() {
  const [user, setUser] = useState(() =>
    JSON.parse(localStorage.getItem("user") || "null"),
  );
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState("shop");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "customer",
  });
  const [productForm, setProductForm] = useState({
    name: "",
    description: "",
    category: "General",
    price: "",
    stock: "",
    imageUrl: "",
  });
  const [vendors, setVendors] = useState([]);
  const [orders, setOrders] = useState([]);

  const total = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart],
  );

  async function loadProducts() {
    try {
      const { data } = await api.get("/products");
      setProducts(data);
    } catch (e) {
      setNotice(
        e.response?.data?.message ||
          "Could not load products. Is the backend running?",
      );
    }
  }
  useEffect(() => {
    loadProducts();
  }, []);

  function saveSession(data) {
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    setUser(data.user);
    setNotice(`Welcome, ${data.user.name}!`);
  }
  async function submitAuth(event, mode) {
    event.preventDefault();
    try {
      const { data } = await api.post(`/auth/${mode}`, form);
      saveSession(data);
      setTab("shop");
    } catch (e) {
      setNotice(e.response?.data?.message || "Authentication failed");
    }
  }
  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setCart([]);
    setTab("shop");
    setNotice("You have logged out.");
  }
  function addToCart(product) {
    setCart((old) => {
      const found = old.find((x) => x._id === product._id);
      return found
        ? old.map((x) =>
            x._id === product._id
              ? { ...x, quantity: Math.min(x.quantity + 1, product.stock) }
              : x,
          )
        : [...old, { ...product, quantity: 1 }];
    });
    setNotice(`${product.name} added to cart`);
  }
  function changeQty(id, delta) {
    setCart((old) =>
      old.map((x) =>
        x._id === id
          ? {
              ...x,
              quantity: Math.max(1, Math.min(x.quantity + delta, x.stock)),
            }
          : x,
      ),
    );
  }
  async function placeOrder() {
    if (!user || user.role !== "customer") {
      setNotice("Please log in with a customer account to place an order.");
      setTab("login");
      return;
    }
    try {
      const { data } = await api.post("/orders", {
        items: cart.map((x) => ({ productId: x._id, quantity: x.quantity })),
      });
      setCart([]);
      setNotice(`Order placed successfully. Order ID: ${data._id}`);
      await loadProducts();
    } catch (e) {
      setNotice(e.response?.data?.message || "Could not place order");
    }
  }
  async function addProduct(event) {
    event.preventDefault();
    try {
      await api.post("/products", productForm);
      setProductForm({
        name: "",
        description: "",
        category: "General",
        price: "",
        stock: "",
        imageUrl: "",
      });
      setNotice("Product added successfully.");
      await loadProducts();
    } catch (e) {
      setNotice(e.response?.data?.message || "Could not add product");
    }
  }
  async function loadVendors() {
    try {
      const { data } = await api.get("/admin/vendors");
      setVendors(data);
    } catch (e) {
      setNotice(e.response?.data?.message || "Could not load vendors");
    }
  }
  async function approveVendor(id) {
    try {
      await api.patch(`/admin/vendors/${id}/approve`);
      setNotice("Vendor approved.");
      loadVendors();
    } catch (e) {
      setNotice(e.response?.data?.message || "Approval failed");
    }
  }
  async function loadOrders() {
    try {
      const { data } = await api.get("/orders/my");
      setOrders(data);
    } catch (e) {
      setNotice(e.response?.data?.message || "Could not load orders");
    }
  }
  function switchTab(next) {
    setTab(next);
    if (next === "admin") loadVendors();
    if (next === "orders") loadOrders();
  }

  const visibleProducts = products.filter((p) =>
    `${p.name} ${p.category} ${p.description}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  return (
    <div className="app-shell">
      <nav className="navbar navbar-expand-lg navbar-dark topbar">
        <div className="container">
          <button
            className="navbar-brand brand-button"
            onClick={() => switchTab("shop")}
          >
            SmartCart<span>.</span>
          </button>
          <button
            className="navbar-toggler"
            data-bs-toggle="collapse"
            data-bs-target="#nav"
          >
            <span className="navbar-toggler-icon" />
          </button>
          <div className="collapse navbar-collapse" id="nav">
            <div className="navbar-nav ms-auto align-items-lg-center gap-lg-2">
              <button
                className="nav-link btn btn-link"
                onClick={() => switchTab("shop")}
              >
                Shop
              </button>
              {user && (
                <button
                  className="nav-link btn btn-link"
                  onClick={() => switchTab("orders")}
                >
                  My Orders
                </button>
              )}
              {user?.role === "vendor" && (
                <button
                  className="nav-link btn btn-link"
                  onClick={() => switchTab("vendor")}
                >
                  Vendor
                </button>
              )}
              {user?.role === "admin" && (
                <button
                  className="nav-link btn btn-link"
                  onClick={() => switchTab("admin")}
                >
                  Admin
                </button>
              )}
              <button
                className="nav-link btn btn-link"
                onClick={() => switchTab("cart")}
              >
                Cart ({cart.reduce((s, x) => s + x.quantity, 0)})
              </button>
              {user ? (
                <>
                  <span className="navbar-text text-white small">
                    {user.name} · {user.role}
                  </span>
                  <button
                    className="btn btn-sm btn-outline-light"
                    onClick={logout}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <button
                    className="btn btn-sm btn-outline-light"
                    onClick={() => switchTab("login")}
                  >
                    Login
                  </button>
                  <button
                    className="btn btn-sm btn-warning"
                    onClick={() => switchTab("register")}
                  >
                    SignUp
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      <header className="hero">
        <div className="container hero-content">
          <div className="eyebrow">ONE MARKETPLACE · MANY SELLERS</div>
          <h1>
            Good finds.
            <br />
            <em>Better shopping.</em>
          </h1>
          <p>Discover products from independent sellers, all in one place.</p>
          <button
            className="btn btn-warning btn-lg rounded-pill px-4"
            onClick={() => switchTab("shop")}
          >
            Explore products
          </button>
        </div>
        <div className="hero-orb orb-one" />
        <div className="hero-orb orb-two" />
      </header>

      <main className="container py-5">
        {notice && (
          <div
            className="alert alert-info alert-dismissible fade show"
            role="alert"
          >
            {notice}
            <button
              type="button"
              className="btn-close"
              onClick={() => setNotice("")}
            />
          </div>
        )}

        {tab === "shop" && (
          <>
            <div className="section-heading d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
              <div>
                <div className="eyebrow text-primary">THE COLLECTION</div>
                <h2>Explore products</h2>
                <p className="text-secondary mb-0">
                  A growing collection from our vendor community.
                </p>
              </div>
              <input
                className="form-control search-box"
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="row g-4">
              {visibleProducts.map((p) => (
                <div className="col-12 col-sm-6 col-lg-4 col-xl-3" key={p._id}>
                  <div className="card product-card h-100">
                    <div className="product-image">
                      {p.imageUrl ? (
                        <img src={p.imageUrl} alt={p.name} />
                      ) : (
                        <span>✦</span>
                      )}
                    </div>
                    <div className="card-body d-flex flex-column">
                      <div className="small text-primary fw-semibold text-uppercase">
                        {p.category}
                      </div>
                      <h5 className="card-title mt-2">{p.name}</h5>
                      <p className="card-text text-secondary small flex-grow-1">
                        {p.description || "A great find from our marketplace."}
                      </p>
                      <div className="d-flex justify-content-between align-items-center mb-3">
                        <strong className="price">{money(p.price)}</strong>
                        <span className="small text-secondary">
                          Stock: {p.stock}
                        </span>
                      </div>
                      <button
                        className="btn btn-dark w-100"
                        disabled={p.stock < 1}
                        onClick={() => addToCart(p)}
                      >
                        {p.stock < 1 ? "Out of stock" : "Add to cart"}
                      </button>
                      <div className="small text-secondary mt-2">
                        Sold by {p.vendor?.name || "Marketplace vendor"}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {visibleProducts.length === 0 && (
                <div className="col-12">
                  <div className="empty-state">
                    No products found. Try another search or add products as an
                    approved vendor.
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {(tab === "login" || tab === "register") && (
          <div className="row justify-content-center">
            <div className="col-12 col-md-7 col-lg-5">
              <div className="panel-card">
                <div className="eyebrow text-primary">YOUR ACCOUNT</div>
                <h2>
                  {tab === "login" ? "Welcome back" : "Create an account"}
                </h2>
                <form
                  onSubmit={(e) =>
                    submitAuth(e, tab === "login" ? "login" : "register")
                  }
                  className="mt-4"
                >
                  {tab === "register" && (
                    <div className="mb-3">
                      <label className="form-label">Full name</label>
                      <input
                        className="form-control"
                        required
                        value={form.name}
                        onChange={(e) =>
                          setForm({ ...form, name: e.target.value })
                        }
                      />
                    </div>
                  )}
                  <div className="mb-3">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-control"
                      required
                      value={form.email}
                      onChange={(e) =>
                        setForm({ ...form, email: e.target.value })
                      }
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Password</label>
                    <input
                      type="password"
                      minLength="6"
                      className="form-control"
                      required
                      value={form.password}
                      onChange={(e) =>
                        setForm({ ...form, password: e.target.value })
                      }
                    />
                  </div>
                  {tab === "register" && (
                    <div className="mb-3">
                      <label className="form-label">Register as</label>
                      <select
                        className="form-select"
                        value={form.role}
                        onChange={(e) =>
                          setForm({ ...form, role: e.target.value })
                        }
                      >
                        <option value="customer">Customer</option>
                        <option value="vendor">Vendor</option>
                      </select>
                      <div className="form-text">
                        Vendor accounts need admin approval before selling.
                      </div>
                    </div>
                  )}
                  <button className="btn btn-dark w-100 mt-2">
                    {tab === "login" ? "Login" : "Create account"}
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {tab === "cart" && (
          <div className="panel-card">
            <div className="eyebrow text-primary">YOUR BAG</div>
            <h2>Shopping cart</h2>
            {cart.length === 0 ? (
              <p className="text-secondary mt-3">Your cart is empty.</p>
            ) : (
              <>
                {cart.map((x) => (
                  <div className="cart-row" key={x._id}>
                    <div>
                      <strong>{x.name}</strong>
                      <div className="small text-secondary">
                        {money(x.price)} each
                      </div>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      <button
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => changeQty(x._id, -1)}
                      >
                        −
                      </button>
                      <span>{x.quantity}</span>
                      <button
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => changeQty(x._id, 1)}
                      >
                        +
                      </button>
                      <strong className="ms-2">
                        {money(x.price * x.quantity)}
                      </strong>
                    </div>
                  </div>
                ))}
                <div className="d-flex justify-content-between align-items-center mt-4">
                  <h4>Total: {money(total)}</h4>
                  <button className="btn btn-warning px-4" onClick={placeOrder}>
                    Place order
                  </button>
                </div>
                <p className="form-text mt-2">
                  Demo checkout: no real payment is collected.
                </p>
              </>
            )}
          </div>
        )}

        {tab === "vendor" && (
          <div className="row g-4">
            <div className="col-lg-5">
              <div className="panel-card">
                <div className="eyebrow text-primary">SELLER STUDIO</div>
                <h2>Add a product</h2>
                {!user?.isApproved && (
                  <div className="alert alert-warning mt-3">
                    Your vendor account is awaiting admin approval.
                  </div>
                )}
                <form onSubmit={addProduct} className="mt-3">
                  {[
                    "name",
                    "description",
                    "category",
                    "price",
                    "stock",
                    "imageUrl",
                  ].map((key) => (
                    <div className="mb-3" key={key}>
                      <label className="form-label text-capitalize">
                        {key === "imageUrl" ? "Image URL (optional)" : key}
                      </label>
                      <input
                        className="form-control"
                        required={["name", "price", "stock"].includes(key)}
                        type={
                          ["price", "stock"].includes(key) ? "number" : "text"
                        }
                        min={["price", "stock"].includes(key) ? "0" : undefined}
                        value={productForm[key]}
                        onChange={(e) =>
                          setProductForm({
                            ...productForm,
                            [key]: e.target.value,
                          })
                        }
                      />
                    </div>
                  ))}
                  <button
                    className="btn btn-dark w-100"
                    disabled={!user?.isApproved}
                  >
                    Publish product
                  </button>
                </form>
              </div>
            </div>
            <div className="col-lg-7">
              <div className="panel-card">
                <h3>Seller checklist</h3>
                <p className="text-secondary">
                  After approval, publish products with accurate prices,
                  descriptions and stock quantities. Customers can then discover
                  them in the marketplace.
                </p>
              </div>
            </div>
          </div>
        )}

        {tab === "admin" && (
          <div className="panel-card">
            <div className="eyebrow text-primary">CONTROL CENTRE</div>
            <h2>Vendor approvals</h2>
            <div className="table-responsive mt-4">
              <table className="table align-middle">
                <thead>
                  <tr>
                    <th>Vendor</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {vendors.map((v) => (
                    <tr key={v._id}>
                      <td>{v.name}</td>
                      <td>{v.email}</td>
                      <td>
                        <span
                          className={`badge ${v.isApproved ? "text-bg-success" : "text-bg-warning"}`}
                        >
                          {v.isApproved ? "Approved" : "Pending"}
                        </span>
                      </td>
                      <td>
                        {!v.isApproved && (
                          <button
                            className="btn btn-sm btn-dark"
                            onClick={() => approveVendor(v._id)}
                          >
                            Approve
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {vendors.length === 0 && (
                <p className="text-secondary">No vendor accounts yet.</p>
              )}
            </div>
          </div>
        )}

        {tab === "orders" && (
          <div className="panel-card">
            <div className="eyebrow text-primary">ORDER HISTORY</div>
            <h2>My orders</h2>
            {orders.length === 0 ? (
              <p className="text-secondary mt-3">
                You have not placed any orders yet.
              </p>
            ) : (
              orders.map((o) => (
                <div className="order-card" key={o._id}>
                  <div className="d-flex justify-content-between flex-wrap gap-2">
                    <strong>Order #{o._id.slice(-7)}</strong>
                    <span className="badge text-bg-primary">{o.status}</span>
                  </div>
                  <div className="small text-secondary mt-1">
                    {new Date(o.createdAt).toLocaleString()}
                  </div>
                  <ul className="mt-3 mb-2">
                    {o.items.map((i, idx) => (
                      <li key={idx}>
                        {i.name} × {i.quantity}
                      </li>
                    ))}
                  </ul>
                  <strong>{money(o.totalAmount)}</strong>
                </div>
              ))
            )}
          </div>
        )}
      </main>

      <footer className="footer">
        <div className="container d-flex flex-wrap justify-content-between gap-2">
          <span>
            SmartCart<span className="text-warning">.</span>
          </span>
          <span>Smart Multi-Vendor E-Commerce Engine · Academic MVP</span>
        </div>
      </footer>
    </div>
  );
}
