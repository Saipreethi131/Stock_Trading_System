import { Router } from "express";
import User from "../models/User.js";
import Trade from "../models/Trade.js";

const router = Router();

// GET /api/admin/users
router.get("/users", async (req, res) => {
  try {
    const users = await User.find().select("-passwordHash").sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/admin/users/:id/role
router.put("/users/:id/role", async (req, res) => {
  try {
    const { role } = req.body;
    if (!["USER", "ADMIN"].includes(role)) {
      return res.status(400).json({ message: "role must be USER or ADMIN" });
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select("-passwordHash");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/admin/users/:id
router.delete("/users/:id", async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ message: "User deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin/transactions
router.get("/transactions", async (req, res) => {
  try {
    const trades = await Trade.find()
      .populate("user", "username email")
      .sort({ timestamp: -1 })
      .limit(200);
    res.json(trades);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin/stats
router.get("/stats", async (req, res) => {
  try {
    const [totalUsers, totalTrades, volumeAgg] = await Promise.all([
      User.countDocuments(),
      Trade.countDocuments(),
      Trade.aggregate([{ $group: { _id: null, total: { $sum: "$total" } } }]),
    ]);
    res.json({
      totalUsers,
      totalTrades,
      totalVolume: volumeAgg[0]?.total || 0,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
