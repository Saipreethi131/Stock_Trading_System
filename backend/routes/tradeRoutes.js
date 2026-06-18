import { Router } from "express";
import { executeTrade, getMyTrades } from "../controllers/tradeController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.post("/", protect, executeTrade);
router.get("/", protect, getMyTrades);

export default router;
