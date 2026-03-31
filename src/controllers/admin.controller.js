const adminService = require("../services/admin.service");

async function loginAdmin(req, res, next) {
  try {
    const result = await adminService.loginAdmin(req.body);

    res.status(200).json({
      success: true,
      message: "Admin login successful.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getDashboard(req, res, next) {
  try {
    const result = await adminService.getDashboard();

    res.status(200).json({
      success: true,
      message: "Admin dashboard fetched successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function listShops(req, res, next) {
  try {
    const result = await adminService.listShops(req.query);

    res.status(200).json({
      success: true,
      message: "Admin shops fetched successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getShopDetails(req, res, next) {
  try {
    const result = await adminService.getShopDetails(req.params.shopId);

    res.status(200).json({
      success: true,
      message: "Admin shop details fetched successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function updateShopStatus(req, res, next) {
  try {
    const result = await adminService.updateShopModerationStatus(req.params.shopId, req.body);

    res.status(200).json({
      success: true,
      message: "Shop status updated successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getDashboard,
  getShopDetails,
  listShops,
  loginAdmin,
  updateShopStatus,
};
