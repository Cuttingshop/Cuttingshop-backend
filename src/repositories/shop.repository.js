const { pool } = require("../config/postgres");

async function listShops({ search }, db = pool) {
  const values = [];
  let whereClause = "";

  if (search) {
    values.push(`%${search}%`);
    whereClause = `
      WHERE sh.name ILIKE $1
      OR sh.address ILIKE $1
      OR EXISTS (
        SELECT 1
        FROM services search_sv
        WHERE search_sv.shop_id = sh.id
        AND search_sv.name ILIKE $1
      )
    `;
  }

  const result = await db.query(
    `
      SELECT
        sh.id,
        sh.name,
        sh.address,
        sh.status,
        sh.latitude,
        sh.longitude,
        sh.created_at,
        MIN(sv.price) AS starting_price,
        COUNT(DISTINCT sv.id) AS service_count,
        COUNT(DISTINCT bk.id) AS booking_count,
        MIN(bs.slot_time) FILTER (
          WHERE bs.status = 'available'
          AND bs.slot_time >= NOW()
        ) AS next_available_slot
      FROM shops sh
      LEFT JOIN services sv ON sv.shop_id = sh.id
      LEFT JOIN bookings bk ON bk.shop_id = sh.id
      LEFT JOIN booking_slots bs ON bs.shop_id = sh.id
      ${whereClause}
      GROUP BY sh.id
      ORDER BY sh.created_at DESC, sh.id DESC
    `,
    values
  );

  return result.rows;
}

async function findShopById(shopId, db = pool) {
  const result = await db.query(
    `
      SELECT
        sh.id,
        sh.name,
        sh.address,
        sh.status,
        sh.latitude,
        sh.longitude,
        sh.created_at,
        MIN(sv.price) AS starting_price,
        COUNT(DISTINCT sv.id) AS service_count,
        COUNT(DISTINCT bk.id) AS booking_count,
        COUNT(DISTINCT bs.id) FILTER (WHERE bs.status = 'available') AS available_slot_count
      FROM shops sh
      LEFT JOIN services sv ON sv.shop_id = sh.id
      LEFT JOIN bookings bk ON bk.shop_id = sh.id
      LEFT JOIN booking_slots bs ON bs.shop_id = sh.id
      WHERE sh.id = $1
      GROUP BY sh.id
      LIMIT 1
    `,
    [shopId]
  );

  return result.rows[0] || null;
}

async function listShopServices(shopId, db = pool) {
  const result = await db.query(
    `
      SELECT id, shop_id, name, price, duration, created_at
      FROM services
      WHERE shop_id = $1
      ORDER BY price ASC, id ASC
    `,
    [shopId]
  );

  return result.rows;
}

async function listShopSlots(shopId, { startAt, endAt }, db = pool) {
  const result = await db.query(
    `
      SELECT id, shop_id, employee_id, slot_time, status, created_at
      FROM booking_slots
      WHERE shop_id = $1
      AND slot_time >= $2
      AND slot_time < $3
      ORDER BY slot_time ASC
    `,
    [shopId, startAt, endAt]
  );

  return result.rows;
}

async function findShopSlotByTime(shopId, slotTime, db = pool) {
  const result = await db.query(
    `
      SELECT id, shop_id, employee_id, slot_time, status, created_at
      FROM booking_slots
      WHERE shop_id = $1
      AND slot_time = $2
      LIMIT 1
    `,
    [shopId, slotTime]
  );

  return result.rows[0] || null;
}

async function createShopSlot({ shopId, employeeId, slotTime, status }, db = pool) {
  const result = await db.query(
    `
      INSERT INTO booking_slots (shop_id, employee_id, slot_time, status)
      VALUES ($1, $2, $3, $4)
      RETURNING id, shop_id, employee_id, slot_time, status, created_at
    `,
    [shopId, employeeId, slotTime, status]
  );

  return result.rows[0];
}

module.exports = {
  listShops,
  findShopById,
  listShopServices,
  listShopSlots,
  findShopSlotByTime,
  createShopSlot,
};
