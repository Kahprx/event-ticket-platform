// Sinh mã VietQR/EMVCo merchant-presented để app ngân hàng/ví đọc được.
// Tham khảo: TCCS 03:2018/NHNN, Napas GUID A000000727, dịch vụ QRIBFTTA.

const encoder = new TextEncoder();

const byteLength = (value) => encoder.encode(value).length;

const tlv = (id, value) => `${id}${String(byteLength(value)).padStart(2, "0")}${value}`;

// CRC-16/CCITT-FALSE: poly 0x1021, init 0xFFFF, không đảo bit.
// Vector kiểm tra: "123456789" -> "29B1".
export const crc16CcittFalse = (text) => {
  let crc = 0xffff;
  for (const byte of encoder.encode(text)) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
};

const toAscii = (value, maxLength = 25) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9 .\-/]/g, "")
    .trim()
    .toUpperCase()
    .slice(0, maxLength);

export const buildVietQrPayload = ({
  bankBin,
  accountNumber,
  amount,
  note,
  merchantName = "SOUNDPASS",
  merchantCity = "HO CHI MINH",
}) => {
  const beneficiary = tlv("00", String(bankBin)) + tlv("01", String(accountNumber));
  const merchantAccount =
    tlv("00", "A000000727") + tlv("01", beneficiary) + tlv("02", "QRIBFTTA");

  const body =
    tlv("00", "01") +
    tlv("01", "12") + // mã động: có sẵn số tiền
    tlv("38", merchantAccount) +
    tlv("52", "0000") +
    tlv("53", "704") + // VND
    tlv("54", String(Math.round(Number(amount) || 0))) +
    tlv("58", "VN") +
    tlv("59", toAscii(merchantName, 25)) +
    tlv("60", toAscii(merchantCity, 15)) +
    tlv("62", tlv("08", toAscii(note, 25))) +
    "6304";

  return body + crc16CcittFalse(body);
};
