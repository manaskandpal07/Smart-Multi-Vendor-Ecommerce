const router = require("express").Router();
const Product = require("../models/Product");
const { protect, allowRoles } = require("../middleware/auth");

router.get("/", async (req, res, next) => {
  try {
    const filter = { active: true };
    if (req.query.search)
      filter.name = { $regex: req.query.search, $options: "i" };
    if (req.query.category) filter.category = req.query.category;
    const products = await Product.find(filter)
      .populate("vendor", "name")
      .sort({ createdAt: -1 });
    res.json(products);
  } catch (error) {
    next(error);
  }
});

router.post(
  "/",
  protect,
  allowRoles("vendor", "admin"),
  async (req, res, next) => {
    try {
      if (req.user.role === "vendor" && !req.user.isApproved) {
        return res
          .status(403)
          .json({
            message: "Your vendor account is waiting for admin approval",
          });
      }
      const { name, description, category, price, stock, imageUrl } = req.body;
      if (!name || price === undefined)
        return res
          .status(400)
          .json({ message: "Product name and price are required" });
      const product = await Product.create({
        name,
        description,
        category,
        price: Number(price),
        stock: Number(stock || 0),
        imageUrl,
        vendor: req.user._id,
      });
      res.status(201).json(product);
    } catch (error) {
      next(error);
    }
  },
);

router.get(
  "/mine",
  protect,
  allowRoles("vendor", "admin"),
  async (req, res, next) => {
    try {
      const products = await Product.find({ vendor: req.user._id }).sort({
        createdAt: -1,
      });
      res.json(products);
    } catch (error) {
      next(error);
    }
  },
);

module.exports = router;
