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

// QR dùng để thanh toán (khác QR vé). Luôn kèm số tiền + nội dung đối soát.
export const buildPaymentQrValue = (booking) => {
  if (!booking) return "";
  const detail = booking.paymentDetail || {};
  const note = detail.transferNote || `SOUNDPASS ${booking.id}`;
  const amount = String(booking.total || 0);

  if (booking.paymentMethod === "Chuyển khoản") {
    const account = (detail.account || "").replace(/\s/g, "");
    return `BANK|${detail.bank || "SCB"}|${account}|${detail.holder || ""}|${amount}|${note}`;
  }
  if (booking.paymentMethod === "MoMo") return `MOMO|${booking.id}|${amount}|${note}`;
  if (booking.paymentMethod === "VNPay") return `VNPAY|${booking.id}|${amount}|${note}`;
  return "";
};
