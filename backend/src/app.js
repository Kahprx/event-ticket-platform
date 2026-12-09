import express from "express";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { clientOrigins } from "./config/env.js";
import authRoutes from "./modules/auth/auth.routes.js";
import adminRoutes from "./modules/admin/admin.routes.js";
import chatbotRoutes from "./modules/chatbot/chatbot.routes.js";
import orderRoutes from "./modules/orders.js";
import { errorHandler, notFound } from "./middleware/error.middleware.js";

export const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: clientOrigins }));
app.use(express.json({ limit: "32kb" }));
app.use(morgan("dev"));
app.get("/api/health", (_req, res) => res.json({ success: true, data: { status: "ok" } }));
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/chatbot", chatbotRoutes);
app.use("/api/orders", orderRoutes);
const frontendDist = join(dirname(fileURLToPath(import.meta.url)), "../../frontend/dist");
if (existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(join(frontendDist, "index.html")));
}
app.use(notFound);
app.use(errorHandler);
