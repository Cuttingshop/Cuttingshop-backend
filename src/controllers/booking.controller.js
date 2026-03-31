const bookingService = require("../services/booking.service");

async function createBooking(req, res, next) {
  try {
    const result = await bookingService.createBooking(req.body, req.user);

    res.status(201).json({
      success: true,
      message: "Booking created successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function listMyBookings(req, res, next) {
  try {
    const result = await bookingService.listMyBookings(req.user.id);

    res.status(200).json({
      success: true,
      message: "Bookings fetched successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getMyBookingDetails(req, res, next) {
  try {
    const result = await bookingService.getMyBookingById(req.params.bookingId, req.user.id);

    res.status(200).json({
      success: true,
      message: "Booking fetched successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function lockSlotForPayment(req, res, next) {
  try {
    const result = await bookingService.lockSlotForPayment(req.params.slotId, req.user);

    res.status(200).json({
      success: true,
      message: "Slot locked for payment successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function releaseSlotLock(req, res, next) {
  try {
    const result = await bookingService.releaseSlotLock(req.params.slotId, req.user);

    res.status(200).json({
      success: true,
      message: "Slot released successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createBooking,
  getMyBookingDetails,
  lockSlotForPayment,
  listMyBookings,
  releaseSlotLock,
};
