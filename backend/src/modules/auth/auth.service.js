import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { createHash, randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import nodemailer from "nodemailer";
import { env } from "../../config/env.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/appError.js";

// Luôn trả về role dạng string (key) cho frontend.
const userSelect = {
  id: true,
  name: true,
  email: true,
  avatar: true,
  phone: true,
  city: true,
  roleKey: true,
  status: true,
  createdAt: true,
  role: { select: { key: true, name: true } },
};

export function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role?.key || user.roleKey,
    roleName: user.role?.name || user.roleKey,
    status: user.status,
    avatar: user.avatar,
    phone: user.phone,
    city: user.city,
    createdAt: user.createdAt,
  };
}

function signToken(user) {
  const role = user.role?.key || user.roleKey;
  return jwt.sign({ role }, env.JWT_SECRET, { subject: user.id, expiresIn: env.JWT_EXPIRES_IN });
}

export async function register({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const user = await prisma.user.create({
      data: { name, email, passwordHash, roleKey: "CUSTOMER" },
      select: userSelect,
    });
    return { user: publicUser(user), token: signToken(user) };
  } catch (error) {
    if (error?.code === "P2002") throw new AppError("Email này đã được sử dụng", 409);
    if (error?.code === "P2003") throw new AppError("Vai trò CUSTOMER chưa tồn tại. Chạy npm run db:seed.", 500);
    throw error;
  }
}

export async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email }, select: { ...userSelect, passwordHash: true } });
  const valid = user && user.status === "ACTIVE" && (await bcrypt.compare(password, user.passwordHash));
  if (!valid) throw new AppError("Email hoặc mật khẩu không đúng", 401);
  return { user: publicUser(user), token: signToken(user) };
}

export async function getUserById(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: userSelect });
  return user ? publicUser(user) : null;
}

export async function updateProfile(userId, input) {
  const user = await prisma.user.update({ where: { id: userId }, data: input, select: userSelect });
  return publicUser(user);
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new AppError("Mật khẩu hiện tại không đúng", 400);
  }
  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
  return { message: "Đã cập nhật mật khẩu" };
}

const hashResetToken = (token) => createHash("sha256").update(token).digest("hex");

async function sendPasswordResetEmail(email, token) {
  const resetUrl = new URL(env.PASSWORD_RESET_URL);
  resetUrl.searchParams.set("token", token);
  const url = resetUrl.toString();
  const text = [
    "ĐẶT LẠI MẬT KHẨU SOUNDPASS",
    "",
    "Bạn vừa yêu cầu đặt lại mật khẩu cho tài khoản Soundpass.",
    `Tạo mật khẩu mới tại đây: ${url}`,
    "",
    "Liên kết chỉ dùng một lần và hết hạn sau 30 phút.",
    "Nếu bạn không yêu cầu thay đổi này, hãy bỏ qua email. Mật khẩu hiện tại của bạn vẫn an toàn.",
  ].join("\n");
  const html = `
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">Tạo mật khẩu mới cho tài khoản Soundpass. Liên kết có hiệu lực trong 30 phút.</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0;padding:28px 12px;background:#f4f1ea;font-family:Arial,Helvetica,sans-serif;color:#17212b">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:#ffffff;border:1px solid #e7e1d7;border-radius:18px;overflow:hidden">
          <tr><td style="padding:27px 34px;background:#101a26">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
              <td width="38" height="38" align="center" valign="middle" style="border-radius:10px;background:#e4572e;color:#ffffff;font-size:21px;font-weight:bold">S</td>
              <td style="padding-left:11px;color:#ffffff;font-size:21px;font-weight:800;letter-spacing:-.7px">sound<span style="color:#f07b54">pass</span></td>
            </tr></table>
          </td></tr>
          <tr><td style="padding:38px 34px 30px">
            <div style="display:inline-block;padding:7px 11px;border-radius:999px;background:#fff0e9;color:#b94322;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase">Bảo mật tài khoản</div>
            <h1 style="margin:18px 0 10px;color:#111b25;font-size:28px;line-height:1.25;letter-spacing:-.6px">Đặt lại mật khẩu</h1>
            <p style="margin:0;color:#5d6873;font-size:15px;line-height:1.7">Bạn vừa yêu cầu tạo mật khẩu mới cho tài khoản Soundpass. Nhấn nút bên dưới để tiếp tục.</p>
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 22px"><tr><td align="center" bgcolor="#e4572e" style="border-radius:10px">
              <a href="${url}" target="_blank" style="display:inline-block;padding:15px 24px;border:1px solid #e4572e;border-radius:10px;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none">Tạo mật khẩu mới&nbsp; →</a>
            </td></tr></table>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 23px;background:#fff8f3;border:1px solid #f5dfd3;border-radius:11px"><tr><td style="padding:14px 16px;color:#784532;font-size:13px;line-height:1.65"><strong>Liên kết chỉ dùng một lần</strong><br/>Liên kết sẽ hết hạn sau 30 phút để bảo vệ tài khoản của bạn.</td></tr></table>
            <p style="margin:0 0 7px;color:#7a838c;font-size:12px;line-height:1.6">Nếu nút không mở được, sao chép đường dẫn này vào trình duyệt:</p>
            <p style="margin:0;word-break:break-all;color:#d14d2a;font-size:12px;line-height:1.6"><a href="${url}" target="_blank" style="color:#d14d2a">${url}</a></p>
            <hr style="height:1px;margin:26px 0 19px;border:0;background:#eee9e1"/>
            <p style="margin:0;color:#7a838c;font-size:12px;line-height:1.7">Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này. Mật khẩu hiện tại của bạn vẫn an toàn.</p>
          </td></tr>
          <tr><td align="center" style="padding:19px 24px;background:#faf9f6;color:#8b9299;font-size:11px;line-height:1.6">Email tự động từ Soundpass · Vui lòng không trả lời email này.</td></tr>
        </table>
      </td></tr>
    </table>`;
  if (env.RESEND_API_KEY) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env.PASSWORD_RESET_FROM || "Soundpass <onboarding@resend.dev>", to: [email], subject: "Đặt lại mật khẩu Soundpass", html, text }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new AppError("Resend không gửi được email. Kiểm tra API key và email người gửi.", 502);
    return;
  }
  if (env.SMTP_USER && env.SMTP_PASS) {
    const transport = nodemailer.createTransport({
      host: env.SMTP_HOST || "smtp.gmail.com",
      port: env.SMTP_PORT || 587,
      secure: Number(env.SMTP_PORT || 587) === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS.replace(/\s/g, "") },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
    try {
      await transport.sendMail({
        from: env.MAIL_FROM || env.PASSWORD_RESET_FROM || `Soundpass <${env.SMTP_USER}>`,
        to: email,
        subject: "Đặt lại mật khẩu Soundpass",
        html,
        text,
      });
    } catch (error) {
      if (["EDNS", "ECONNECTION", "ETIMEDOUT", "ECONNREFUSED", "ESOCKET"].includes(error.code)) {
        throw new AppError("Máy chủ không kết nối được Gmail SMTP. Kiểm tra mạng hoặc quyền truy cập smtp.gmail.com:587 rồi thử lại.", 502);
      }
      if (error.code === "EAUTH" || error.responseCode === 535) {
        throw new AppError("Gmail từ chối đăng nhập SMTP. Kiểm tra đúng Gmail và tạo App Password mới khi đã bật xác minh 2 bước.", 502);
      }
      throw new AppError("Gmail SMTP không gửi được email. Kiểm tra cấu hình người gửi rồi thử lại.", 502);
    }
    return;
  }
  throw new AppError("Email chưa được cấu hình. Hãy đặt RESEND_API_KEY hoặc GMAIL_SMTP_USER và GMAIL_SMTP_APP_PASSWORD trong backend/.env.", 503);
}

export async function forgotPassword(email) {
  if (!env.RESEND_API_KEY && !(env.SMTP_USER && env.SMTP_PASS)) {
    throw new AppError("Email chưa được cấu hình. Thêm SMTP_USER và SMTP_PASS vào backend/.env rồi khởi động lại backend.", 503);
  }
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true, status: true } });
  if (!user || user.status !== "ACTIVE") return;
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashResetToken(token);
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw(Prisma.sql`DELETE FROM "PasswordResetToken" WHERE "userId" = ${user.id}`);
    await tx.$executeRaw(Prisma.sql`INSERT INTO "PasswordResetToken" ("id", "tokenHash", "userId", "expiresAt", "createdAt") VALUES (${randomBytes(16).toString("hex")}, ${tokenHash}, ${user.id}, ${expiresAt}, NOW())`);
  });
  try {
    await sendPasswordResetEmail(user.email, token);
  } catch (error) {
    await prisma.$executeRaw(Prisma.sql`DELETE FROM "PasswordResetToken" WHERE "tokenHash" = ${tokenHash}`);
    throw error;
  }
}

export async function resetPassword(token, password) {
  const tokenHash = hashResetToken(token);
  const [reset] = await prisma.$queryRaw(Prisma.sql`SELECT "id", "userId", "expiresAt" FROM "PasswordResetToken" WHERE "tokenHash" = ${tokenHash} LIMIT 1`);
  if (!reset || reset.expiresAt <= new Date()) {
    if (reset) await prisma.$executeRaw(Prisma.sql`DELETE FROM "PasswordResetToken" WHERE "id" = ${reset.id}`);
    throw new AppError("Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Hãy yêu cầu liên kết mới.", 400);
  }
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: reset.userId }, data: { passwordHash } });
    await tx.$executeRaw(Prisma.sql`DELETE FROM "PasswordResetToken" WHERE "userId" = ${reset.userId}`);
  });
}
