const { pool } = require("../config/postgres");

async function ensureAdminColumns(db = pool) {
  await db.query(`
    ALTER TABLE users
    ADD COLUMN IF NOT EXISTS password VARCHAR(255)
  `);
}

async function findUserByEmail(email, db = pool) {
  const result = await db.query(
    `
      SELECT id, name, email, phone, role, password, created_at
      FROM users
      WHERE email = $1
      LIMIT 1
    `,
    [email]
  );

  return result.rows[0] || null;
}

async function findAdminUser(db = pool) {
  const result = await db.query(
    `
      SELECT id, name, email, phone, role, password, created_at
      FROM users
      WHERE role = 'admin'
      ORDER BY id ASC
      LIMIT 1
    `
  );

  return result.rows[0] || null;
}

async function createAdminUser(payload, db = pool) {
  const result = await db.query(
    `
      INSERT INTO users (name, email, phone, role, password)
      VALUES ($1, $2, $3, 'admin', $4)
      RETURNING id, name, email, phone, role, password, created_at
    `,
    [payload.name, payload.email, payload.phone, payload.password]
  );

  return result.rows[0];
}

async function updateAdminUser(userId, payload, db = pool) {
  const result = await db.query(
    `
      UPDATE users
      SET name = $2, email = $3, password = $4
      WHERE id = $1
      RETURNING id, name, email, phone, role, password, created_at
    `,
    [userId, payload.name, payload.email, payload.password]
  );

  return result.rows[0] || null;
}

async function getDashboardCounts(db = pool) {
  const result = await db.query(`
    SELECT
      (SELECT COUNT(*) FROM users) AS total_users,
      (SELECT COUNT(*) FROM users WHERE role = 'partner') AS total_partners,
      (SELECT COUNT(*) FROM shops) AS total_shops,
      (SELECT COUNT(*) FROM shops WHERE status = 'active') AS active_shops,
      (SELECT COUNT(*) FROM shops WHERE status = 'pending') AS pending_shops,
      (SELECT COUNT(*) FROM shops WHERE status = 'rejected') AS rejected_shops,
      (SELECT COUNT(*) FROM bookings) AS total_bookings
  `);

  return result.rows[0];
}

async function getRecentShops(db = pool) {
  const result = await db.query(
    `
      SELECT id, owner_id, name, address, status, created_at
      FROM shops
      ORDER BY created_at DESC, id DESC
      LIMIT 5
    `
  );

  return result.rows;
}

async function getGrowthSeries(db = pool) {
  const shops = await db.query(`
    SELECT
      TO_CHAR(created_at::date, 'YYYY-MM-DD') AS day,
      COUNT(*)::int AS count
    FROM shops
    WHERE created_at >= NOW() - INTERVAL '6 days'
    GROUP BY created_at::date
    ORDER BY day ASC
  `);

  const bookings = await db.query(`
    SELECT
      TO_CHAR(created_at::date, 'YYYY-MM-DD') AS day,
      COUNT(*)::int AS count
    FROM bookings
    WHERE created_at >= NOW() - INTERVAL '6 days'
    GROUP BY created_at::date
    ORDER BY day ASC
  `);

  return {
    shops: shops.rows,
    bookings: bookings.rows,
  };
}

async function listShopsWithOwner({ status, search }, db = pool) {
  const values = [];
  const conditions = [];

  if (status) {
    values.push(status);
    conditions.push(`sh.status = $${values.length}`);
  }

  if (search) {
    values.push(`%${search}%`);
    conditions.push(`(sh.name ILIKE $${values.length} OR COALESCE(sh.address, '') ILIKE $${values.length})`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const result = await db.query(
    `
      SELECT
        sh.id,
        sh.owner_id,
        sh.name,
        sh.address,
        sh.status,
        sh.created_at,
        usr.name AS owner_name,
        usr.email AS owner_email,
        usr.phone AS owner_phone,
        COUNT(DISTINCT sv.id)::int AS service_count,
        COUNT(DISTINCT bk.id)::int AS booking_count
      FROM shops sh
      LEFT JOIN users usr ON usr.id = sh.owner_id
      LEFT JOIN services sv ON sv.shop_id = sh.id
      LEFT JOIN bookings bk ON bk.shop_id = sh.id
      ${whereClause}
      GROUP BY sh.id, usr.id
      ORDER BY sh.created_at DESC, sh.id DESC
    `,
    values
  );

  return result.rows;
}

async function findShopForAdmin(shopId, db = pool) {
  const result = await db.query(
    `
      SELECT
        sh.id,
        sh.owner_id,
        sh.name,
        sh.address,
        sh.latitude,
        sh.longitude,
        sh.status,
        sh.created_at,
        usr.name AS owner_name,
        usr.email AS owner_email,
        usr.phone AS owner_phone,
        COUNT(DISTINCT sv.id)::int AS service_count,
        COUNT(DISTINCT bk.id)::int AS booking_count
      FROM shops sh
      LEFT JOIN users usr ON usr.id = sh.owner_id
      LEFT JOIN services sv ON sv.shop_id = sh.id
      LEFT JOIN bookings bk ON bk.shop_id = sh.id
      WHERE sh.id = $1
      GROUP BY sh.id, usr.id
      LIMIT 1
    `,
    [shopId]
  );

  return result.rows[0] || null;
}

async function listShopServicesForAdmin(shopId, db = pool) {
  const result = await db.query(
    `
      SELECT id, name, price, duration, created_at
      FROM services
      WHERE shop_id = $1
      ORDER BY created_at DESC, id DESC
    `,
    [shopId]
  );

  return result.rows;
}

async function updateShopStatus(shopId, status, db = pool) {
  const result = await db.query(
    `
      UPDATE shops
      SET status = $2
      WHERE id = $1
      RETURNING id, owner_id, name, address, status, created_at
    `,
    [shopId, status]
  );

  return result.rows[0] || null;
}

module.exports = {
  createAdminUser,
  ensureAdminColumns,
  findAdminUser,
  findShopForAdmin,
  findUserByEmail,
  getDashboardCounts,
  getGrowthSeries,
  getRecentShops,
  listShopsWithOwner,
  listShopServicesForAdmin,
  updateAdminUser,
  updateShopStatus,
};
