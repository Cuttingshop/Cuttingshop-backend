const healthService = require("../services/health.service");

function getApiHealth(req, res) {
  const health = healthService.getApiHealth();

  res.status(200).json({
    success: true,
    data: health,
  });
}

module.exports = {
  getApiHealth,
};
