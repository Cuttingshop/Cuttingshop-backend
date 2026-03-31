const { pool } = require("../config/postgres");
const { env } = require("../config/env");
const bookingRepository = require("../repositories/booking.repository");
const { createHttpError } = require("../utils/create-http-error");
const { sendBookingConfirmationEmail } = require("./email.service");

function formatBooking(booking) {
  return {
    id: booking.id,
    userId: booking.user_id,
    shopId: booking.shop_id,
    employeeId: booking.employee_id,
    serviceId: booking.service_id,
    slotId: booking.slot_id,
    bookingStatus: booking.booking_status,
    totalAmount: booking.total_amount === null ? null : Number(booking.total_amount),
    paymentType: booking.payment_type,
    createdAt: booking.created_at,
    shopName: booking.shop_name,
    shopAddress: booking.shop_address,
    serviceName: booking.service_name,
    serviceDuration: booking.service_duration,
    slotTime: booking.slot_time,
  };
}

function isActiveLockForUser(slot, userId) {
  return (
    slot.status === "temp_locked" &&
    Number(slot.locked_by_user_id) === Number(userId) &&
    slot.lock_expires_at &&
    new Date(slot.lock_expires_at) > new Date()
  );
}

function buildLockExpiryDate() {
  const expiresAt = new Date();
  expiresAt.setMinutes(expiresAt.getMinutes() + env.slotLockMinutes);
  return expiresAt;
}

function formatLockedSlot(slot) {
  return {
    id: slot.id,
    shopId: slot.shop_id,
    employeeId: slot.employee_id,
    slotTime: slot.slot_time,
    status: slot.status,
    lockedByUserId: slot.locked_by_user_id,
    lockExpiresAt: slot.lock_expires_at,
  };
}

async function createBooking(payload, currentUser = null) {
  if (!pool) {
    throw createHttpError("Database connection is not configured.", 500);
  }

  const userId = Number(currentUser?.id || payload.userId);
  const shopId = Number(payload.shopId);
  const serviceId = Number(payload.serviceId);
  const slotId = payload.slotId ? Number(payload.slotId) : null;
  const employeeId = payload.employeeId ? Number(payload.employeeId) : null;
  const paymentType = payload.paymentType?.trim() || "cash";
  const bookingStatus = payload.bookingStatus?.trim() || "confirmed";

  if (!userId || !shopId || !serviceId) {
    throw createHttpError("userId, shopId, and serviceId are required.", 400);
  }

  const user = await bookingRepository.findBookingUserById(userId);

  if (!user) {
    throw createHttpError("User not found.", 404);
  }

  const shop = await bookingRepository.findBookingShopById(shopId);

  if (!shop) {
    throw createHttpError("Shop not found.", 404);
  }

  const service = await bookingRepository.findBookingServiceById(serviceId);

  if (!service) {
    throw createHttpError("Service not found.", 404);
  }

  if (service.shop_id !== shopId) {
    throw createHttpError("Selected service does not belong to the selected shop.", 400);
  }

  const client = await pool.connect();
  let slot = null;
  let booking = null;

  try {
    await client.query("BEGIN");
    await bookingRepository.ensureSlotLockColumns(client);
    await bookingRepository.releaseExpiredSlotLocks(client);

    if (slotId) {
      slot = await bookingRepository.findBookingSlotByIdForUpdate(slotId, client);

      if (!slot) {
        throw createHttpError("Booking slot not found.", 404);
      }

      if (slot.shop_id !== shopId) {
        throw createHttpError("Selected slot does not belong to the selected shop.", 400);
      }

      if (slot.status && slot.status.toLowerCase() === "booked") {
        throw createHttpError("Selected slot is already booked.", 409);
      }

      if (slot.status === "temp_locked" && !isActiveLockForUser(slot, userId)) {
        throw createHttpError("Selected slot is temporarily locked by another user.", 409);
      }
    }

    booking = await bookingRepository.createBookingRecord(
      {
        userId,
        shopId,
        employeeId: employeeId || slot?.employee_id || null,
        serviceId,
        slotId,
        bookingStatus,
        totalAmount: service.price || 0,
        paymentType,
      },
      client
    );

    if (slotId) {
      await bookingRepository.updateBookingSlotStatus(slotId, "booked", client);
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  let emailDelivery = null;
  let emailError = null;

  if (user.email) {
    try {
      emailDelivery = await sendBookingConfirmationEmail({
        to: user.email,
        customerName: user.name,
        salonName: shop.name,
        serviceName: service.name,
        bookingDate: slot?.slot_time
          ? new Date(slot.slot_time).toISOString().slice(0, 10)
          : null,
        bookingTime: slot?.slot_time
          ? new Date(slot.slot_time).toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
            })
          : null,
        bookingId: `BK-${booking.id}`,
      });
    } catch (error) {
      emailError = error.message;
    }
  }

  return {
    booking: formatBooking(booking),
    emailSent: Boolean(emailDelivery),
    emailDelivery,
    emailError,
  };
}

async function listMyBookings(userId) {
  if (!userId) {
    throw createHttpError("A valid user id is required.", 400);
  }

  const bookings = await bookingRepository.listBookingsByUserId(userId);

  return bookings.map(formatBooking);
}

async function getMyBookingById(bookingId, userId) {
  const normalizedBookingId = Number(bookingId);

  if (!normalizedBookingId || !userId) {
    throw createHttpError("A valid booking id is required.", 400);
  }

  const booking = await bookingRepository.findBookingByIdForUser(normalizedBookingId, userId);

  if (!booking) {
    throw createHttpError("Booking not found.", 404);
  }

  return formatBooking(booking);
}

async function lockSlotForPayment(slotId, currentUser) {
  if (!pool) {
    throw createHttpError("Database connection is not configured.", 500);
  }

  const normalizedSlotId = Number(slotId);
  const userId = Number(currentUser?.id);

  if (!normalizedSlotId || !userId) {
    throw createHttpError("A valid slot and authenticated user are required.", 400);
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await bookingRepository.ensureSlotLockColumns(client);
    await bookingRepository.releaseExpiredSlotLocks(client);

    const slot = await bookingRepository.findBookingSlotByIdForUpdate(normalizedSlotId, client);

    if (!slot) {
      throw createHttpError("Booking slot not found.", 404);
    }

    if (slot.status === "booked") {
      throw createHttpError("Selected slot is already booked.", 409);
    }

    if (slot.status === "temp_locked" && !isActiveLockForUser(slot, userId)) {
      throw createHttpError("Selected slot is temporarily locked by another user.", 409);
    }

    const expiresAt = buildLockExpiryDate();
    const lockedSlot = await bookingRepository.lockBookingSlot(normalizedSlotId, userId, expiresAt, client);

    await client.query("COMMIT");

    return {
      slot: formatLockedSlot(lockedSlot),
      expiresAt,
      lockDurationMinutes: env.slotLockMinutes,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function releaseSlotLock(slotId, currentUser) {
  if (!pool) {
    throw createHttpError("Database connection is not configured.", 500);
  }

  const normalizedSlotId = Number(slotId);
  const userId = Number(currentUser?.id);

  if (!normalizedSlotId || !userId) {
    throw createHttpError("A valid slot and authenticated user are required.", 400);
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await bookingRepository.ensureSlotLockColumns(client);
    await bookingRepository.releaseExpiredSlotLocks(client);

    const slot = await bookingRepository.findBookingSlotByIdForUpdate(normalizedSlotId, client);

    if (!slot) {
      throw createHttpError("Booking slot not found.", 404);
    }

    if (slot.status === "booked") {
      throw createHttpError("Booked slots cannot be released.", 400);
    }

    if (
      slot.status === "temp_locked" &&
      Number(slot.locked_by_user_id) !== userId &&
      slot.lock_expires_at &&
      new Date(slot.lock_expires_at) > new Date()
    ) {
      throw createHttpError("This slot is locked by another user.", 403);
    }

    const releasedSlot = await bookingRepository.releaseBookingSlotLock(normalizedSlotId, client);

    await client.query("COMMIT");

    return {
      slot: formatLockedSlot(releasedSlot),
      released: true,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

module.exports = {
  createBooking,
  getMyBookingById,
  lockSlotForPayment,
  listMyBookings,
  releaseSlotLock,
};
