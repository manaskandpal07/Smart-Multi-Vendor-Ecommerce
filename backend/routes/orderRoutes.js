
const router = require("express").Router();
const mongoose = require("mongoose");
const Product = require("../models/Product");
const Order = require("../models/Order");
const { protect, allowRoles } = require("../middleware/auth");

router.post("/", protect, allowRoles("customer"), async (req, res) => {
  const cartItems = req.body.items;

  if (!Array.isArray(cartItems) || cartItems.length === 0) {
    return res.status(400).json({
      message: "Your cart is empty",
    });
  }

  // Store products whose stock has been reduced
  const reservedItems = [];

  try {
    const items = [];
    let totalAmount = 0;

    for (const entry of cartItems) {
      const quantity = Number(entry.quantity);

      if (!Number.isInteger(quantity) || quantity < 1) {
        throw new Error("Invalid product quantity");
      }

      if (!mongoose.isValidObjectId(entry.productId)) {
        throw new Error("Invalid product ID");
      }

      // Atomically check stock and reduce it
      const product = await Product.findOneAndUpdate(
        {
          _id: entry.productId,
          active: true,
          stock: { $gte: quantity },
        },
        {
          $inc: { stock: -quantity },
        },
        {
          new: true,
        }
      );

      if (!product) {
        throw new Error(
          "A product is unavailable or has insufficient stock"
        );
      }

      // Remember stock reduction for rollback
      reservedItems.push({
        productId: product._id,
        quantity: quantity,
      });

      items.push({
        product: product._id,
        vendor: product.vendor,
        name: product.name,
        quantity: quantity,
        unitPrice: product.price,
      });

      totalAmount += product.price * quantity;
    }

    // Create order after reserving all products
    const createdOrder = await Order.create({
      customer: req.user._id,
      items,
      totalAmount,
    });

    return res.status(201).json(createdOrder);

  } catch (error) {

    // Restore stock if checkout fails
    const rollbackResults = await Promise.allSettled(
      reservedItems.map((item) =>
        Product.updateOne(
          { _id: item.productId },
          { $inc: { stock: item.quantity } }
        )
      )
    );

    const rollbackFailed = rollbackResults.some(
      (result) => result.status === "rejected"
    );

    if (rollbackFailed) {
      console.error("WARNING: Some product stock could not be restored.");
    }

    return res.status(400).json({
      message: error.message || "Could not place order",
    });
  }
});

router.get("/my", protect, allowRoles("customer"), async (req, res, next) => {
  try {
    const orders = await Order.find({
      customer: req.user._id,
    }).sort({
      createdAt: -1,
    });

    res.json(orders);
  } catch (error) {
    next(error);
  }
});

module.exports = router;


