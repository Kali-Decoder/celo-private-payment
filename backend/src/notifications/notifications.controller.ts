import type {FastifyInstance} from "fastify";
import {requireAuth} from "../middleware/auth.js";
import {sendError} from "../auth/auth.controller.js";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "./notifications.service.js";

export async function notificationsRoutes(app: FastifyInstance) {
  app.get<{
    Querystring: {filter?: string; limit?: string};
  }>("/notifications", {preHandler: requireAuth}, async (req, reply) => {
    try {
      if (!req.user) return reply.code(401).send({error: "unauthorized"});
      const limit = req.query.limit ? Number(req.query.limit) : undefined;
      return await listNotifications({
        userId: req.user.sub,
        filter: req.query.filter,
        limit: Number.isFinite(limit) ? limit : undefined,
      });
    } catch (err) {
      return sendError(reply, err);
    }
  });

  app.post("/notifications/read-all", {preHandler: requireAuth}, async (req, reply) => {
    try {
      if (!req.user) return reply.code(401).send({error: "unauthorized"});
      return await markAllNotificationsRead(req.user.sub);
    } catch (err) {
      return sendError(reply, err);
    }
  });

  app.patch<{Params: {id: string}}>("/notifications/:id/read", {preHandler: requireAuth}, async (req, reply) => {
    try {
      if (!req.user) return reply.code(401).send({error: "unauthorized"});
      return await markNotificationRead(req.user.sub, req.params.id);
    } catch (err) {
      return sendError(reply, err);
    }
  });
}
