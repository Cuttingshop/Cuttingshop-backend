const express = require("express");

const { getApiHealth } = require("../controllers/health.controller");

const router = express.Router();

router.get("/", getApiHealth);

module.exports = router;
