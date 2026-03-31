const { pool } = require("../config/postgres");

async function ensureSlotLockColumns(db = pool) {
  await db.query(`
    ALTER TABLE booking_slots
    ADD COLUMN IF NOT EXISTS locked_by_user_id INTEGER
  `);

  await db.query(`
    ALTER TABLE booking_slots
    ADD COLUMN IF NOT EXISTS lock_expires_at TIMESTAMP
  `);
}

async function releaseExpiredSlotLocks(db = pool) {
  await db.query(
    `
      UPDATE booking_slots
      SET
        status = 'available',
        locked_by_user_id = NULL,
        lock_expires_at = NULL
      WHERE status = 'temp_locked'
      AND lock_expires_at IS NOT NULL
      AND lock_expires_at <= NOW()
    `
  );
}

async function findBookingUserById(userId, db = pool) {
  const result = await db.query(
    `
      SELECT id, name, email, phone, role, created_at
      FROM users
      WHERE id = $1
      LIMIT 1
    `,
    [userId]
  );

  return result.rows[0] || null;
}

async function findBookingShopById(shopId, db = pool) {
  const result = await db.query(
    `
      SELECT id, name, address, status
      FROM shops
      WHERE id = $1
      LIMIT 1
    `,
    [shopId]
  );

  return result.rows[0] || null;
}

async function findBookingServiceById(serviceId, db = pool) {
  const result = await db.query(
    `
      SELECT id, shop_id, name, price, duration
      FROM services
      WHERE id = $1
      LIMIT 1
    `,
    [serviceId]
  );

  return result.rows[0] || null;
}

async function findBookingSlotById(slotId, db = pool) {
  const result = await db.query(
    `
      SELECT id, shop_id, employee_id, slot_time, status, locked_by_user_id, lock_expires_at
      FROM booking_slots
      WHERE id = $1
      LIMIT 1
    `,
    [slotId]
  );

  return result.rows[0] || null;
}

async function findBookingSlotByIdForUpdate(slotId, db = pool) {
  const result = await db.query(
    `
      SELECT id, shop_id, employee_id, slot_time, status, locked_by_user_id, lock_expires_at
      FROM booking_slots
      WHERE id = $1
      LIMIT 1
      FOR UPDATE
    `,
    [slotId]
  );

  return result.rows[0] || null;
}

async function createBookingRecord(payload, db = pool) {
  const result = await db.query(
    `
      INSERT INTO bookings (
        user_id,
        shop_id,
        employee_id,
        service_id,
        slot_id,
        booking_status,
        total_amount,
        payment_type
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING
        id,
        user_id,
        shop_id,
        employee_id,
        service_id,
        slot_id,
        booking_status,
        total_amount,
        payment_type,
        created_at
    `,
    [
      payload.userId,
      payload.shopId,
      payload.employeeId,
      payload.serviceId,
      payload.slotId,
      payload.bookingStatus,
      payload.totalAmount,
      payload.paymentType,
    ]
  );

  return result.rows[0];
}

async function updateBookingSlotStatus(slotId, status, db = pool) {
  await db.query(
    `
      UPDATE booking_slots
      SET
        status = $1,
        locked_by_user_id = NULL,
        lock_expires_at = NULL
      WHERE id = $2
    `,
    [status, slotId]
  );
}

async function lockBookingSlot(slotId, userId, expiresAt, db = pool) {
  const result = await db.query(
    `
      UPDATE booking_slots
      SET
        status = 'temp_locked',
        locked_by_user_id = $2,
        lock_expires_at = $3
      WHERE id = $1
      RETURNING id, shop_id, employee_id, slot_time, status, locked_by_user_id, lock_expires_at
    `,
    [slotId, userId, expiresAt]
  );

  return result.rows[0] || null;
}

async function releaseBookingSlotLock(slotId, db = pool) {
  const result = await db.query(
    `
      UPDATE booking_slots
      SET
        status = 'available',
        locked_by_user_id = NULL,
        lock_expires_at = NULL
      WHERE id = $1
      RETURNING id, shop_id, employee_id, slot_time, status, locked_by_user_id, lock_expires_at
    `,
    [slotId]
  );

  return result.rows[0] || null;
}

async function listBookingsByUserId(userId, db = pool) {
  const result = await db.query(
    `
      SELECT
        bk.id,
        bk.user_id,
        bk.shop_id,
        bk.employee_id,
        bk.service_id,
        bk.slot_id,
        bk.booking_status,
        bk.total_amount,
        bk.payment_type,
        bk.created_at,
        sh.name AS shop_name,
        sh.address AS shop_address,
        sv.name AS service_name,
        sv.duration AS service_duration,
        slot.slot_time
      FROM bookings bk
      INNER JOIN shops sh ON sh.id = bk.shop_id
      INNER JOIN services sv ON sv.id = bk.service_id
      LEFT JOIN booking_slots slot ON slot.id = bk.slot_id
      WHERE bk.user_id = $1
      ORDER BY COALESCE(slot.slot_time, bk.created_at) DESC, bk.id DESC
    `,
    [userId]
  );

  return result.rows;
}

async function findBookingByIdForUser(bookingId, userId, db = pool) {
  const result = await db.query(
    `
      SELECT
        bk.id,
        bk.user_id,
        bk.shop_id,
        bk.employee_id,
        bk.service_id,
        bk.slot_id,
        bk.booking_status,
        bk.total_amount,
        bk.payment_type,
        bk.created_at,
        sh.name AS shop_name,
        sh.address AS shop_address,
        sv.name AS service_name,
        sv.duration AS service_duration,
        slot.slot_time
      FROM bookings bk
      INNER JOIN shops sh ON sh.id = bk.shop_id
      INNER JOIN services sv ON sv.id = bk.service_id
      LEFT JOIN booking_slots slot ON slot.id = bk.slot_id
      WHERE bk.id = $1 AND bk.user_id = $2
      LIMIT 1
    `,
    [bookingId, userId]
  );

  return result.rows[0] || null;
}

module.exports = {
  ensureSlotLockColumns,
  findBookingByIdForUser,
  findBookingServiceById,
  findBookingShopById,
  findBookingSlotById,
  findBookingSlotByIdForUpdate,
  findBookingUserById,
  createBookingRecord,
  lockBookingSlot,
  releaseBookingSlotLock,
  releaseExpiredSlotLocks,
  updateBookingSlotStatus,
  listBookingsByUserId,
};
