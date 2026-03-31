const shopRepository = require("../repositories/shop.repository");
const bookingRepository = require("../repositories/booking.repository");
const { createHttpError } = require("../utils/create-http-error");

function formatMoney(value) {
  return value === null || value === undefined ? null : Number(value);
}

function formatShopSummary(shop) {
  return {
    id: shop.id,
    name: shop.name,
    address: shop.address,
    status: shop.status,
    coordinates:
      shop.latitude !== null && shop.longitude !== null
        ? {
            latitude: Number(shop.latitude),
            longitude: Number(shop.longitude),
          }
        : null,
    stats: {
      startingPrice: formatMoney(shop.starting_price),
      serviceCount: Number(shop.service_count || 0),
      bookingCount: Number(shop.booking_count || 0),
    },
    nextAvailableSlot: shop.next_available_slot,
    badge:
      Number(shop.booking_count || 0) > 5
        ? "Popular"
        : Number(shop.service_count || 0) > 3
        ? "Full Service"
        : "Fresh Pick",
  };
}

function formatService(service) {
  return {
    id: service.id,
    shopId: service.shop_id,
    name: service.name,
    price: formatMoney(service.price),
    duration: service.duration,
  };
}

function formatSlot(slot) {
  return {
    id: slot.id,
    shopId: slot.shop_id,
    employeeId: slot.employee_id,
    dateTime: slot.slot_time,
    status: slot.status,
    isAvailable: slot.status === "available",
  };
}

function formatDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function resolveDateRange(date) {
  const baseDate = date ? new Date(`${date}T00:00:00`) : new Date();

  if (Number.isNaN(baseDate.getTime())) {
    throw createHttpError("Please provide a valid date in YYYY-MM-DD format.", 400);
  }

  const startAt = new Date(baseDate);
  startAt.setHours(0, 0, 0, 0);

  const endAt = new Date(startAt);
  endAt.setDate(endAt.getDate() + 1);

  return { startAt, endAt };
}

async function listShops(query) {
  await bookingRepository.ensureSlotLockColumns();
  await bookingRepository.releaseExpiredSlotLocks();

  const search = query.search?.trim() || "";
  const shops = await shopRepository.listShops({ search });

  return {
    items: shops.map(formatShopSummary),
    search,
  };
}

async function getShopDetails(shopId) {
  const normalizedShopId = Number(shopId);

  if (!normalizedShopId) {
    throw createHttpError("A valid shop id is required.", 400);
  }

  await bookingRepository.ensureSlotLockColumns();
  await bookingRepository.releaseExpiredSlotLocks();

  const shop = await shopRepository.findShopById(normalizedShopId);

  if (!shop) {
    throw createHttpError("Shop not found.", 404);
  }

  const services = await shopRepository.listShopServices(normalizedShopId);
  const nextSlots = await shopRepository.listShopSlots(
    normalizedShopId,
    resolveDateRange(formatDateKey(new Date()))
  );

  return {
    ...formatShopSummary(shop),
    about:
      "Clean grooming spaces, easy digital booking, and quick confirmation for everyday salon visits.",
    services: services.map(formatService),
    availableSlotCount: Number(shop.available_slot_count || 0),
    nextSlots: nextSlots.filter((slot) => slot.status === "available").slice(0, 6).map(formatSlot),
  };
}

async function getShopSlots(shopId, query) {
  const normalizedShopId = Number(shopId);

  if (!normalizedShopId) {
    throw createHttpError("A valid shop id is required.", 400);
  }

  await bookingRepository.ensureSlotLockColumns();
  await bookingRepository.releaseExpiredSlotLocks();

  const shop = await shopRepository.findShopById(normalizedShopId);

  if (!shop) {
    throw createHttpError("Shop not found.", 404);
  }

  const { startAt, endAt } = resolveDateRange(query.date);
  const slots = await shopRepository.listShopSlots(normalizedShopId, { startAt, endAt });

  return {
    shopId: normalizedShopId,
    date: formatDateKey(startAt),
    items: slots.map(formatSlot),
  };
}

module.exports = {
  listShops,
  getShopDetails,
  getShopSlots,
};
