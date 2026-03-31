const bcrypt = require("bcrypt");

const { env } = require("../config/env");
const adminRepository = require("../repositories/admin.repository");
const { generateToken } = require("../utils/generate-token");
const { createHttpError } = require("../utils/create-http-error");

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    createdAt: user.created_at,
  };
}

function mapShop(shop) {
  return {
    id: shop.id,
    ownerId: shop.owner_id,
    name: shop.name,
    address: shop.address,
    status: shop.status,
    createdAt: shop.created_at,
    owner: {
      name: shop.owner_name,
      email: shop.owner_email,
      phone: shop.owner_phone,
    },
    metrics: {
      serviceCount: Number(shop.service_count || 0),
      bookingCount: Number(shop.booking_count || 0),
    },
  };
}

async function ensureBootstrapAdmin() {
  await adminRepository.ensureAdminColumns();

  const hashedPassword = await bcrypt.hash(env.adminPassword, 10);
  let admin = await adminRepository.findUserByEmail(env.adminEmail);

  if (!admin) {
    const existingAdmin = await adminRepository.findAdminUser();

    if (existingAdmin) {
      admin = await adminRepository.updateAdminUser(existingAdmin.id, {
        name: env.adminName,
        email: env.adminEmail,
        password: hashedPassword,
      });

      return admin;
    }

    admin = await adminRepository.createAdminUser({
      name: env.adminName,
      email: env.adminEmail,
      phone: "0000000000",
      password: hashedPassword,
    });

    return admin;
  }

  admin = await adminRepository.updateAdminUser(admin.id, {
    name: env.adminName,
    email: env.adminEmail,
    password: hashedPassword,
  });

  return admin;
}

async function loginAdmin(payload) {
  const email = payload.email?.trim().toLowerCase();
  const password = payload.password?.trim();

  if (!email || !password) {
    throw createHttpError("Email and password are required.", 400);
  }

  await ensureBootstrapAdmin();

  const admin = await adminRepository.findUserByEmail(email);

  if (!admin || admin.role !== "admin") {
    throw createHttpError("Invalid admin credentials.", 401);
  }

  const isValid = await bcrypt.compare(password, admin.password || "");

  if (!isValid) {
    throw createHttpError("Invalid admin credentials.", 401);
  }

  return {
    token: generateToken(admin),
    user: sanitizeUser(admin),
  };
}

async function getDashboard() {
  const [counts, recentShops, growth] = await Promise.all([
    adminRepository.getDashboardCounts(),
    adminRepository.getRecentShops(),
    adminRepository.getGrowthSeries(),
  ]);

  return {
    overview: {
      totalUsers: Number(counts.total_users || 0),
      totalPartners: Number(counts.total_partners || 0),
      totalShops: Number(counts.total_shops || 0),
      activeShops: Number(counts.active_shops || 0),
      pendingShops: Number(counts.pending_shops || 0),
      rejectedShops: Number(counts.rejected_shops || 0),
      totalBookings: Number(counts.total_bookings || 0),
    },
    growth,
    recentShops: recentShops.map(mapShop),
  };
}

async function listShops(query) {
  const status = query.status?.trim().toLowerCase() || "";
  const search = query.search?.trim() || "";
  const shops = await adminRepository.listShopsWithOwner({ status, search });

  return {
    items: shops.map(mapShop),
    filters: {
      status,
      search,
    },
  };
}

async function getShopDetails(shopId) {
  const normalizedShopId = Number(shopId);

  if (!normalizedShopId) {
    throw createHttpError("A valid shop id is required.", 400);
  }

  const shop = await adminRepository.findShopForAdmin(normalizedShopId);

  if (!shop) {
    throw createHttpError("Shop not found.", 404);
  }

  const services = await adminRepository.listShopServicesForAdmin(normalizedShopId);

  return {
    ...mapShop(shop),
    coordinates:
      shop.latitude !== null && shop.longitude !== null
        ? {
            latitude: Number(shop.latitude),
            longitude: Number(shop.longitude),
          }
        : null,
    services: services.map((service) => ({
      id: service.id,
      name: service.name,
      price: Number(service.price || 0),
      duration: service.duration,
      createdAt: service.created_at,
    })),
  };
}

async function updateShopModerationStatus(shopId, payload) {
  const normalizedShopId = Number(shopId);
  const nextStatus = payload.status?.trim().toLowerCase();

  if (!normalizedShopId || !nextStatus) {
    throw createHttpError("Shop id and status are required.", 400);
  }

  if (!["active", "pending", "rejected"].includes(nextStatus)) {
    throw createHttpError("Status must be active, pending, or rejected.", 400);
  }

  const shop = await adminRepository.updateShopStatus(normalizedShopId, nextStatus);

  if (!shop) {
    throw createHttpError("Shop not found.", 404);
  }

  return mapShop(shop);
}

module.exports = {
  getDashboard,
  getShopDetails,
  listShops,
  loginAdmin,
  updateShopModerationStatus,
};
