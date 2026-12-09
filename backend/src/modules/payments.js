import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";
import { AppError } from "../utils/appError.js";

const createFields = ["accessKey", "amount", "extraData", "ipnUrl", "orderId", "orderInfo", "partnerCode", "redirectUrl", "requestId", "requestType"];
const apiUrl = env.MOMO_ENV === "production"
  ? "https://payment.momo.vn/v2/gateway/api/create"
  : "https://test-payment.momo.vn/v2/gateway/api/create";
const canonical = (data, fields) => fields.map((key) => `${key}=${data[key] ?? ""}`).join("&");
const sign = (value) => createHmac("sha256", env.MOMO_SECRET_KEY).update(value, "utf8").digest("hex");

function secureEqual(left, right) {
  const a = Buffer.from(String(left || ""), "utf8");
  const b = Buffer.from(String(right || ""), "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export function momoConfigured() {
  return Boolean(env.MOMO_PARTNER_CODE && env.MOMO_ACCESS_KEY && env.MOMO_SECRET_KEY && env.MOMO_REDIRECT_URL && env.MOMO_IPN_URL);
}

export function verifyMomoIpn(payload) {
  if (!momoConfigured()) return false;
  const value = `accessKey=${env.MOMO_ACCESS_KEY}&amount=${payload.amount}&extraData=${payload.extraData ?? ""}&message=${payload.message ?? ""}&orderId=${payload.orderId}&orderInfo=${payload.orderInfo ?? ""}&orderType=${payload.orderType ?? ""}&partnerCode=${payload.partnerCode}&payType=${payload.payType ?? ""}&requestId=${payload.requestId}&responseTime=${payload.responseTime}&resultCode=${payload.resultCode}&transId=${payload.transId}`;
  return secureEqual(sign(value), payload.signature);
}

export async function createMomoPayment({ orderCode, amount, requestId, description }) {
  if (!momoConfigured()) throw new AppError("MoMo chưa được cấu hình. Hãy thêm thông tin merchant vào backend/.env.", 503);
  const request = {
    partnerCode: env.MOMO_PARTNER_CODE,
    partnerName: env.MOMO_PARTNER_NAME,
    storeId: env.MOMO_STORE_ID,
    requestId,
    amount: String(amount),
    orderId: orderCode,
    orderInfo: description.slice(0, 255),
    redirectUrl: env.MOMO_REDIRECT_URL,
    ipnUrl: env.MOMO_IPN_URL,
    lang: "vi",
    requestType: "captureWallet",
    autoCapture: true,
    extraData: "",
  };
  const body = { ...request, signature: sign(canonical({ ...request, accessKey: env.MOMO_ACCESS_KEY }, createFields)) };
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.resultCode !== 0 || !result.payUrl) {
    throw new AppError(result.message || "MoMo không tạo được giao dịch. Vui lòng thử lại.", 502);
  }
  return result;
}

export async function queryMomoPayment({ orderCode, requestId }) {
  if (!momoConfigured()) return null;
  const url = env.MOMO_ENV === "production"
    ? "https://payment.momo.vn/v2/gateway/api/query"
    : "https://test-payment.momo.vn/v2/gateway/api/query";
  const request = { partnerCode: env.MOMO_PARTNER_CODE, requestId, orderId: orderCode, lang: "vi" };
  const data = `accessKey=${env.MOMO_ACCESS_KEY}&orderId=${orderCode}&partnerCode=${env.MOMO_PARTNER_CODE}&requestId=${requestId}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ ...request, signature: sign(data) }),
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) return null;
  return response.json().catch(() => null);
}

export const newPaymentRequestId = () => randomBytes(16).toString("hex");
