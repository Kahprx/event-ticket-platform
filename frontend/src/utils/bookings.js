// Luồng vé: QR chỉ tồn tại sau khi đơn ở trạng thái PAID.
export const PAYMENT_PAID = "PAID";
export const PAYMENT_PENDING = "PENDING";

export const isBookingPaid = (booking) => {
  if (!booking) return false;
  if (booking.paymentStatus) return booking.paymentStatus === PAYMENT_PAID;

  // Dữ liệu cũ chưa có paymentStatus thì coi như đã thanh toán.
  return ["confirmed", "paid", "used"].includes(booking.status);
};

export const buildQrValue = (booking) => {
  if (!booking) return "";
  const seatPart = booking.seats?.length
    ? booking.seats.join(",")
    : `${booking.zone || "general"}x${booking.quantity || 1}`;
  return `SOUNDPASS|${booking.id}|${booking.eventId}|${seatPart}`;
};
