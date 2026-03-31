const shopService = require("../services/shop.service");

async function listShops(req, res, next) {
  try {
    const result = await shopService.listShops(req.query);

    res.status(200).json({
      success: true,
      message: "Shops fetched successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getShopDetails(req, res, next) {
  try {
    const result = await shopService.getShopDetails(req.params.shopId);

    res.status(200).json({
      success: true,
      message: "Shop details fetched successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getShopSlots(req, res, next) {
  try {
    const result = await shopService.getShopSlots(req.params.shopId, req.query);

    res.status(200).json({
      success: true,
      message: "Slots fetched successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listShops,
  getShopDetails,
  getShopSlots,
};
