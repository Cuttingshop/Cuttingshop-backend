const express = require("express");

const shopController = require("../controllers/shop.controller");
const slotController = require("../controllers/slot.controller");

const router = express.Router();

router.get("/", shopController.listShops);
router.post("/:shopId/slots", slotController.createSlot);
router.post("/:shopId/slots/seed", slotController.seedSlots);
router.get("/:shopId", shopController.getShopDetails);
router.get("/:shopId/slots", shopController.getShopSlots);

module.exports = router;
