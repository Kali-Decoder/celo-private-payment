import Fastify from "fastify";
import {authRoutes} from "./auth/auth.controller.js";
import {usersRoutes} from "./users/users.controller.js";
import {notesRoutes} from "./notes/notes.controller.js";
import {paymentsRoutes} from "./payments/payments.controller.js";
import {activityRoutes} from "./activity/activity.controller.js";
import {notificationsRoutes} from "./notifications/notifications.controller.js";
import {settingsRoutes} from "./settings/settings.controller.js";

export async function buildApp() {
  const app = Fastify({logger: true});

  const allowedOrigins = (process.env.CORS_ORIGIN || "*")
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  app.addHook("onRequest", async (req, reply) => {
    const requestOrigin = req.headers.origin;
    let allowOrigin = "*";
    if (allowedOrigins.includes("*")) {
      allowOrigin = requestOrigin || "*";
    } else if (requestOrigin && allowedOrigins.includes(requestOrigin)) {
      allowOrigin = requestOrigin;
    } else if (!requestOrigin && allowedOrigins[0]) {
      // non-browser clients (curl / server)
      allowOrigin = allowedOrigins[0];
    } else if (requestOrigin) {
      // Reflect nothing useful — still answer OPTIONS so browser gets a clear CORS failure
      allowOrigin = allowedOrigins[0] || "*";
    }

    reply.header("Access-Control-Allow-Origin", allowOrigin);
    reply.header("Access-Control-Allow-Credentials", "true");
    reply.header("Access-Control-Allow-Headers", "Authorization, Content-Type");
    reply.header("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
    reply.header("Vary", "Origin");
    if (req.method === "OPTIONS") {
      return reply.code(204).send();
    }
  });

  app.get("/health", async () => ({ok: true, service: "envelope-backend"}));

  await authRoutes(app);
  await usersRoutes(app);
  await notesRoutes(app);
  await paymentsRoutes(app);
  await activityRoutes(app);
  await notificationsRoutes(app);
  await settingsRoutes(app);

  return app;
}
