const shopRepository = require("../repositories/shop.repository");
const { createHttpError } = require("../utils/create-http-error");

function formatSlot(slot) {
  return {
    id: slot.id,
    shopId: slot.shop_id,
    employeeId: slot.employee_id,
    dateTime: slot.slot_time,
    status: slot.status,
    createdAt: slot.created_at,
  };
}

function parseSlotDateTime(input) {
  const parsed = new Date(input);

  if (Number.isNaN(parsed.getTime())) {
    throw createHttpError("Please provide a valid slotTime.", 400);
  }

  return parsed;
}

function buildSeedDateTime(date, time) {
  const value = new Date(`${date}T${time}:00`);

  if (Number.isNaN(value.getTime())) {
    throw createHttpError("Please provide valid seed dates and times.", 400);
  }

  return value;
}

async function ensureShopExists(shopId) {
  const shop = await shopRepository.findShopById(shopId);

  if (!shop) {
    throw createHttpError("Shop not found.", 404);
  }

  return shop;
}

async function createSingleSlot(shopId, payload) {
  const normalizedShopId = Number(shopId);

  if (!normalizedShopId) {
    throw createHttpError("A valid shop id is required.", 400);
  }

  await ensureShopExists(normalizedShopId);

  const slotTime = parseSlotDateTime(payload.slotTime);
  const employeeId = payload.employeeId ? Number(payload.employeeId) : null;
  const status = payload.status?.trim() || "available";

  const existingSlot = await shopRepository.findShopSlotByTime(normalizedShopId, slotTime);

  if (existingSlot) {
    throw createHttpError("A slot already exists for this shop at the selected time.", 409);
  }

  const slot = await shopRepository.createShopSlot({
    shopId: normalizedShopId,
    employeeId,
    slotTime,
    status,
  });

  return formatSlot(slot);
}

async function seedShopSlots(shopId, payload = {}) {
  const normalizedShopId = Number(shopId);

  if (!normalizedShopId) {
    throw createHttpError("A valid shop id is required.", 400);
  }

  await ensureShopExists(normalizedShopId);

  const employeeId = payload.employeeId ? Number(payload.employeeId) : null;
  const status = payload.status?.trim() || "available";
  const days = Math.min(Math.max(Number(payload.days) || 5, 1), 14);
  const times = Array.isArray(payload.times) && payload.times.length
    ? payload.times
    : ["10:00", "11:30", "13:00", "15:30", "17:00", "18:30"];

  const startDate = payload.startDate
    ? new Date(`${payload.startDate}T00:00:00`)
    : new Date();

  if (Number.isNaN(startDate.getTime())) {
    throw createHttpError("Please provide a valid startDate in YYYY-MM-DD format.", 400);
  }

  startDate.setHours(0, 0, 0, 0);

  const created = [];
  const skipped = [];

  for (let dayIndex = 0; dayIndex < days; dayIndex += 1) {
    const day = new Date(startDate);
    day.setDate(startDate.getDate() + dayIndex);
    const dateKey = day.toISOString().slice(0, 10);

    for (const time of times) {
      const slotTime = buildSeedDateTime(dateKey, String(time));
      const existingSlot = await shopRepository.findShopSlotByTime(normalizedShopId, slotTime);

      if (existingSlot) {
        skipped.push(formatSlot(existingSlot));
        continue;
      }

      const slot = await shopRepository.createShopSlot({
        shopId: normalizedShopId,
        employeeId,
        slotTime,
        status,
      });

      created.push(formatSlot(slot));
    }
  }

  return {
    shopId: normalizedShopId,
    createdCount: created.length,
    skippedCount: skipped.length,
    created,
    skipped,
  };
}

module.exports = {
  createSingleSlot,
  seedShopSlots,
};
