import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, CheckCircle2, Clock3, Copy, CreditCard, MapPin, ShieldCheck } from "lucide-react";
import { getEventById } from "../data/events.js";
import { eventLocationName } from "../utils/events.js";
import { formatDateTime, formatVnd } from "../utils/format.js";
import { buildPaymentQrValue, isBookingPaid } from "../utils/bookings.js";
import { useAppStore } from "../store/appStore.js";
import QRCodeTicket from "../components/QRCodeTicket.jsx";
import EmptyState from "../components/EmptyState.jsx";
import Stepper from "../components/Stepper.jsx";

export default function PaymentPendingPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const bookingId = params.get("booking");
  const booking = useAppStore((state) => state.bookings.find((item) => item.id === bookingId));
  const markBookingPaid = useAppStore((state) => state.markBookingPaid);
  const pushToast = useAppStore((state) => state.pushToast);
  const event = booking ? getEventById(booking.eventId) : null;
  const detail = booking?.paymentDetail || {};
  const isCard = booking?.paymentMethod === "Thẻ ngân hàng";
  const isTransfer = booking?.paymentMethod === "Chuyển khoản";
  const transferNote = detail.transferNote || `SOUNDPASS ${booking?.id || ""}`;
  const paymentQrValue = buildPaymentQrValue(booking);

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      pushToast({ type: "success", title: "Đã sao chép", message: text });
    } catch {
      pushToast({ type: "error", title: "Không sao chép được", message: "Vui lòng chọn và copy thủ công." });
    }
  };

  if (!booking || !event) {
    return (
      <div className="container-page py-12">
        <EmptyState
          icon={Clock3}
          title="Không tìm thấy đơn chờ thanh toán"
          description="Mã đặt vé không đúng hoặc đơn đã bị xóa."
          actionLabel="Về trang chủ"
          actionTo="/"
        />
      </div>
    );
  }

  if (isBookingPaid(booking)) {
    return (
      <div className="container-page max-w-2xl py-12 text-center">
        <div className="card p-8">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-success text-white">
            <CheckCircle2 size={28} />
          </span>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-ink-900">Đơn đã thanh toán</h1>
          <p className="mt-2 text-[13px] text-muted">Mã QR đã sẵn sàng trong Vé của tôi.</p>
          <Link to={`/payment/success?booking=${booking.id}`} className="btn btn-primary btn-sm mt-5">
            Xem vé của tôi
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    );
  }

  const confirmPayment = () => {
    markBookingPaid(booking.id);
    pushToast({
      type: "success",
      title: "Thanh toán đã xác nhận",
      message: "Mã QR đã được tạo. Chỉ bạn mới xem được vé của đơn này.",
    });
    navigate(`/payment/success?booking=${booking.id}`, { replace: true });
  };

  return (
    <div className="container-page max-w-2xl py-9 sm:py-12">
      <div className="mb-6 flex justify-center">
        <Stepper current={1} />
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-col items-center border-b border-line bg-warning-soft/60 px-6 py-8 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-warning text-white">
            <Clock3 size={28} />
          </span>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-ink-900 sm:text-[28px]">
            Chờ thanh toán
          </h1>
          <p className="mt-2 max-w-md text-[13px] leading-6 text-muted">
            Chỗ đã được giữ. Vui lòng hoàn tất thanh toán qua <strong>{booking.paymentMethod}</strong> rồi bấm xác nhận.
            Mã QR sẽ chỉ được tạo sau khi tiền về.
          </p>
          <div className="mt-4 rounded-lg border border-line bg-white px-4 py-2.5">
            <p className="text-[11px] uppercase tracking-wide text-muted-2">Mã đặt vé</p>
            <p className="mt-0.5 font-mono text-[16px] font-bold text-ink-900">{booking.id}</p>
          </div>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-2">Sự kiện</p>
            <h2 className="mt-1.5 text-[17px] font-bold text-ink-900">{event.name}</h2>
            <p className="mt-1 text-[13px] text-muted">{formatDateTime(event.date, event.time)}</p>
            <p className="mt-1 flex items-center gap-1 text-[13px] text-muted">
              <MapPin size={14} className="shrink-0 text-accent" />
              {event.venue}, {eventLocationName(event)}
            </p>
          </div>

          <div className="rounded-lg bg-paper/70 px-4 py-3">
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-muted">Số tiền cần thanh toán</span>
              <span className="font-display text-xl font-extrabold text-ink-900">{formatVnd(booking.total)}</span>
            </div>
            {isCard && (
              <div className="mt-2 flex items-center gap-2 border-t border-line pt-2 text-[12px] text-muted">
                <CreditCard size={14} className="shrink-0 text-accent" />
                Thẻ <strong className="font-mono text-ink-900">•••• {detail.cardLast4 || "----"}</strong>
                {detail.holder && <span className="truncate">· {detail.holder}</span>}
              </div>
            )}
            {isTransfer && (
              <div className="mt-2 border-t border-line pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                  <span className="text-muted">Ngân hàng / STK</span>
                  <span className="font-semibold text-ink-900">
                    {detail.bank || "SCB"} · <span className="font-mono">{detail.account || "1900 2026 88"}</span>
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                  <span className="text-muted">Nội dung chuyển khoản</span>
                  <span className="font-mono font-bold text-accent-dark">{transferNote}</span>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(transferNote)}
                  className="btn btn-secondary btn-sm mt-2"
                >
                  <Copy size={13} />
                  Copy nội dung CK
                </button>
              </div>
            )}
          </div>

          {!isCard && paymentQrValue && (
            <div className="flex flex-col items-center rounded-lg border border-line bg-white p-4 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-2">
                Mã QR thanh toán {booking.paymentMethod}
              </p>
              <QRCodeTicket value={paymentQrValue} size={148} className="mt-3" />
              <p className="mt-3 text-[12px] leading-5 text-muted">
                Quét mã, chuyển đúng <strong className="text-ink-900">{formatVnd(booking.total)}</strong> với nội dung{" "}
                <strong className="font-mono text-accent-dark">{transferNote}</strong>.
              </p>
              <p className="mt-1 text-[11px] text-muted-2">Demo QR để đối soát giao diện, không thanh toán qua app thật.</p>
            </div>
          )}

          <div className="flex items-start gap-2 rounded-lg border border-line px-4 py-3 text-[12px] leading-5 text-muted">
            <ShieldCheck size={16} className="mt-0.5 shrink-0 text-success" />
            <p>
              Đơn chưa thanh toán không có mã QR, không tải được vé và không cho nhân viên soát vé quét.
              Chỗ giữ sẽ hết hạn sau 10 phút nếu bạn không hoàn tất.
            </p>
          </div>

          <button type="button" onClick={confirmPayment} className="btn btn-primary btn-block">
            <CheckCircle2 size={16} />
            {isCard
              ? "Xác nhận thanh toán thẻ"
              : isTransfer
                ? "Tôi đã chuyển khoản xong"
                : "Tôi đã thanh toán xong"}
          </button>
          <div className="flex justify-center gap-2">
            <Link to="/checkout" className="btn btn-ghost btn-sm">Quay lại thanh toán</Link>
            <Link to="/my-tickets" className="btn btn-ghost btn-sm">Vé của tôi</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
