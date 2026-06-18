import Trade from "../models/Trade.js";
import Portfolio from "../models/Portfolio.js";
import User from "../models/User.js";
import { getQuote } from "../services/priceService.js";

// POST /api/trades
export const executeTrade = async (req, res) => {
  try {
    const { symbol, type, quantity, price: clientPrice } = req.body;

    if (!symbol || !type || !quantity) {
      return res.status(400).json({ message: "symbol, type, quantity required" });
    }

    if (!["BUY", "SELL"].includes(type)) {
      return res.status(400).json({ message: "type must be BUY or SELL" });
    }

    const qty = parseInt(quantity, 10);
    if (!qty || qty < 1) {
      return res.status(400).json({ message: "quantity must be at least 1" });
    }

    const quoteData = await getQuote(symbol);
    if (!quoteData || !quoteData.price) {
      return res.status(400).json({ message: "Could not fetch price for " + symbol });
    }

    const price = quoteData.price;
    const total = price * qty;
    const symbolUpper = symbol.toUpperCase();

    const user = await User.findById(req.user._id);

    if (type === "BUY") {
      if (user.balance < total) {
        return res.status(400).json({ message: "Insufficient balance" });
      }

      user.balance = parseFloat((user.balance - total).toFixed(2));
      await user.save();

      const existing = await Portfolio.findOne({ user: user._id, symbol: symbolUpper });
      if (existing) {
        const newQty = existing.quantity + qty;
        const newAvg = (existing.avgBuyPrice * existing.quantity + total) / newQty;
        existing.quantity = newQty;
        existing.avgBuyPrice = parseFloat(newAvg.toFixed(4));
        existing.currentPrice = price;
        if (quoteData.name) existing.name = quoteData.name;
        await existing.save();
      } else {
        await Portfolio.create({
          user: user._id,
          symbol: symbolUpper,
          name: quoteData.name || "",
          quantity: qty,
          avgBuyPrice: price,
          currentPrice: price,
        });
      }
    } else {
      const holding = await Portfolio.findOne({ user: user._id, symbol: symbolUpper });
      if (!holding || holding.quantity < qty) {
        return res.status(400).json({ message: "Insufficient shares to sell" });
      }

      user.balance = parseFloat((user.balance + total).toFixed(2));
      await user.save();

      holding.quantity -= qty;
      if (holding.quantity === 0) {
        await holding.deleteOne();
      } else {
        holding.currentPrice = price;
        await holding.save();
      }
    }

    const trade = await Trade.create({
      user: user._id,
      symbol: symbolUpper,
      name: quoteData.name || "",
      type,
      quantity: qty,
      price,
      total,
    });

    res.json({ trade, balance: user.balance });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/trades — get current user's transaction history
export const getMyTrades = async (req, res) => {
  try {
    const trades = await Trade.find({ user: req.user._id })
      .sort({ timestamp: -1 })
      .limit(100);
    res.json(trades);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
