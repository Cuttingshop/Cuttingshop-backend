const userRepository = require("../repositories/user.repository");
const { createHttpError } = require("../utils/create-http-error");

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validatePhone(phone) {
  return /^[0-9]{10}$/.test(phone);
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    createdAt: user.created_at || user.createdAt,
  };
}

async function getMyProfile(userId) {
  const user = await userRepository.findUserById(userId);

  if (!user) {
    throw createHttpError("User not found.", 404);
  }

  return sanitizeUser(user);
}

async function updateMyProfile(userId, payload) {
  const existingUser = await userRepository.findUserById(userId);

  if (!existingUser) {
    throw createHttpError("User not found.", 404);
  }

  const updates = {};

  if (payload.name !== undefined) {
    const name = payload.name.trim();

    if (!name) {
      throw createHttpError("Name cannot be empty.", 400);
    }

    updates.name = name;
  }

  if (payload.email !== undefined) {
    const email = payload.email.trim().toLowerCase();

    if (email && !validateEmail(email)) {
      throw createHttpError("Please provide a valid email address.", 400);
    }

    updates.email = email || null;
  }

  if (payload.phone !== undefined) {
    const phone = payload.phone.trim();

    if (!validatePhone(phone)) {
      throw createHttpError("Please provide a valid 10-digit phone number.", 400);
    }

    updates.phone = phone;
  }

  if (!Object.keys(updates).length) {
    return sanitizeUser(existingUser);
  }

  const conflict = await userRepository.findConflictingUser({
    email: updates.email || null,
    phone: updates.phone,
    excludeUserId: userId,
  });

  if (conflict) {
    throw createHttpError("Another account already uses this email or phone.", 409);
  }

  const user = await userRepository.updateUserById(userId, updates);

  return sanitizeUser(user);
}

module.exports = {
  getMyProfile,
  updateMyProfile,
};
