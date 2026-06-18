import { Router } from "express";
import Portfolio from "../models/Portfolio.js";
import { getQuote } from "../services/priceService.js";

const router = Router();

// GET /api/portfolio
router.get("/", async (req, res) => {
  try {
    const holdings = await Portfolio.find({ user: req.user._id });

    const enriched = await Promise.all(
      holdings.map(async (h) => {
        try {
          const q = await getQuote(h.symbol);
          return {
            ...h.toObject(),
            currentPrice: q?.price || h.avgBuyPrice,
          };
        } catch {
          return { ...h.toObject(), currentPrice: h.avgBuyPrice };
        }
      })
    );

    res.json(enriched);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/portfolio/summary
router.get("/summary", async (req, res) => {
  try {
    const holdings = await Portfolio.find({ user: req.user._id });

    let totalInvested = 0;
    let currentValue = 0;

    await Promise.all(
      holdings.map(async (h) => {
        totalInvested += h.avgBuyPrice * h.quantity;
        try {
          const q = await getQuote(h.symbol);
          currentValue += (q?.price || h.avgBuyPrice) * h.quantity;
        } catch {
          currentValue += h.avgBuyPrice * h.quantity;
        }
      })
    );

    const pnl = currentValue - totalInvested;
    const pnlPercent = totalInvested > 0 ? (pnl / totalInvested) * 100 : 0;

    res.json({ totalInvested, currentValue, pnl, pnlPercent });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
