const slotService = require("../services/slot.service");

async function createSlot(req, res, next) {
  try {
    const result = await slotService.createSingleSlot(req.params.shopId, req.body);

    res.status(201).json({
      success: true,
      message: "Slot created successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function seedSlots(req, res, next) {
  try {
    const result = await slotService.seedShopSlots(req.params.shopId, req.body);

    res.status(201).json({
      success: true,
      message: "Slots seeded successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createSlot,
  seedSlots,
};
