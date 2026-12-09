ALTER TABLE "TicketType" ADD COLUMN "reserved" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Order" ADD COLUMN "expiresAt" TIMESTAMP(3);
ALTER TABLE "OrderItem" ADD COLUMN "seatCodes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Payment" ADD COLUMN "requestId" TEXT;
CREATE UNIQUE INDEX "Payment_requestId_key" ON "Payment"("requestId");
ALTER TABLE "Ticket" ADD COLUMN "seatCode" TEXT;
CREATE UNIQUE INDEX "Ticket_eventId_seatCode_key" ON "Ticket"("eventId", "seatCode");
CREATE TABLE "SeatReservation" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "seatCode" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SeatReservation_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "SeatReservation_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "SeatReservation_eventId_seatCode_key" ON "SeatReservation"("eventId", "seatCode");
CREATE INDEX "SeatReservation_expiresAt_idx" ON "SeatReservation"("expiresAt");
CREATE INDEX "SeatReservation_orderId_idx" ON "SeatReservation"("orderId");
