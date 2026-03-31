const express = require("express");

const adminController = require("../controllers/admin.controller");
const { requireAdmin } = require("../middlewares/auth.middleware");

const router = express.Router();

router.post("/auth/login", adminController.loginAdmin);
router.get("/dashboard", requireAdmin, adminController.getDashboard);
router.get("/shops", requireAdmin, adminController.listShops);
router.get("/shops/:shopId", requireAdmin, adminController.getShopDetails);
router.patch("/shops/:shopId/status", requireAdmin, adminController.updateShopStatus);

module.exports = router;
