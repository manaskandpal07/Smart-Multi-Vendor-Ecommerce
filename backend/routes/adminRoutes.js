const router = require("express").Router();
const User = require("../models/User");
const { protect, allowRoles } = require("../middleware/auth");

router.get(
  "/vendors",
  protect,
  allowRoles("admin"),
  async (_req, res, next) => {
    try {
      const vendors = await User.find({ role: "vendor" })
        .select("-password")
        .sort({ createdAt: -1 });
      res.json(vendors);
    } catch (error) {
      next(error);
    }
  },
);

router.patch(
  "/vendors/:id/approve",
  protect,
  allowRoles("admin"),
  async (req, res, next) => {
    try {
      const vendor = await User.findOneAndUpdate(
        { _id: req.params.id, role: "vendor" },
        { isApproved: true },
        { new: true },
      ).select("-password");
      if (!vendor) return res.status(404).json({ message: "Vendor not found" });
      res.json(vendor);
    } catch (error) {
      next(error);
    }
  },
);

module.exports = router;
