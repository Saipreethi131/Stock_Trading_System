import mongoose from "mongoose";

const portfolioSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    symbol: { type: String, required: true, uppercase: true },
    name: { type: String, default: "" },
    quantity: { type: Number, required: true, default: 0 },
    avgBuyPrice: { type: Number, required: true },
    currentPrice: { type: Number },
  },
  { timestamps: true }
);

portfolioSchema.index({ user: 1, symbol: 1 }, { unique: true });

const Portfolio = mongoose.model("Portfolio", portfolioSchema);
export default Portfolio;
