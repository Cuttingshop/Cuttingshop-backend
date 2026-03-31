const { pool } = require("../config/postgres");

function buildUserSelect() {
  return `
    SELECT id, name, email, phone, role, created_at
    FROM users
  `;
}

async function findUserById(userId, db = pool) {
  const result = await db.query(
    `
      ${buildUserSelect()}
      WHERE id = $1
      LIMIT 1
    `,
    [userId]
  );

  return result.rows[0] || null;
}

async function findUserByEmail(email, db = pool) {
  const result = await db.query(
    `
      ${buildUserSelect()}
      WHERE email = $1
      LIMIT 1
    `,
    [email]
  );

  return result.rows[0] || null;
}

async function findConflictingUser({ email, phone, excludeUserId }, db = pool) {
  const conditions = [];
  const values = [];

  if (email) {
    values.push(email);
    conditions.push(`email = $${values.length}`);
  }

  if (phone) {
    values.push(phone);
    conditions.push(`phone = $${values.length}`);
  }

  if (!conditions.length) {
    return null;
  }

  if (excludeUserId) {
    values.push(excludeUserId);
  }

  const result = await db.query(
    `
      ${buildUserSelect()}
      WHERE (${conditions.join(" OR ")})
      ${excludeUserId ? `AND id <> $${values.length}` : ""}
      LIMIT 1
    `,
    values
  );

  return result.rows[0] || null;
}

async function updateUserById(userId, updates, db = pool) {
  const values = [];
  const assignments = [];

  if (updates.name !== undefined) {
    values.push(updates.name);
    assignments.push(`name = $${values.length}`);
  }

  if (updates.email !== undefined) {
    values.push(updates.email);
    assignments.push(`email = $${values.length}`);
  }

  if (updates.phone !== undefined) {
    values.push(updates.phone);
    assignments.push(`phone = $${values.length}`);
  }

  if (!assignments.length) {
    return findUserById(userId, db);
  }

  values.push(userId);

  const result = await db.query(
    `
      UPDATE users
      SET ${assignments.join(", ")}
      WHERE id = $${values.length}
      RETURNING id, name, email, phone, role, created_at
    `,
    values
  );

  return result.rows[0] || null;
}

module.exports = {
  findUserByEmail,
  findUserById,
  findConflictingUser,
  updateUserById,
};
