import type {FastifyInstance} from "fastify";
import {requireAuth} from "../middleware/auth.js";
import {sendError} from "../auth/auth.controller.js";
import {getSettings, updateSettings} from "./settings.service.js";

export async function settingsRoutes(app: FastifyInstance) {
  app.get("/settings", {preHandler: requireAuth}, async (req, reply) => {
    try {
      if (!req.user) return reply.code(401).send({error: "unauthorized"});
      return await getSettings(req.user.sub);
    } catch (err) {
      return sendError(reply, err);
    }
  });

  app.patch<{
    Body: {
      displayName?: string;
      email?: string;
      prefs?: Record<string, boolean>;
    };
  }>("/settings", {preHandler: requireAuth}, async (req, reply) => {
    try {
      if (!req.user) return reply.code(401).send({error: "unauthorized"});
      return await updateSettings(req.user.sub, req.body ?? {});
    } catch (err) {
      return sendError(reply, err);
    }
  });
}
