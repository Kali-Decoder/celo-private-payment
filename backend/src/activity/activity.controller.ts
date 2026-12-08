import type {FastifyInstance} from "fastify";
import {requireAuth} from "../middleware/auth.js";
import {sendError} from "../auth/auth.controller.js";
import {listActivity} from "./activity.service.js";

export async function activityRoutes(app: FastifyInstance) {
  app.get<{
    Querystring: {tone?: string; rangeDays?: string; limit?: string};
  }>("/activity", {preHandler: requireAuth}, async (req, reply) => {
    try {
      if (!req.user) return reply.code(401).send({error: "unauthorized"});
      const rangeDays = req.query.rangeDays ? Number(req.query.rangeDays) : undefined;
      const limit = req.query.limit ? Number(req.query.limit) : undefined;
      return await listActivity({
        userId: req.user.sub,
        tone: req.query.tone,
        rangeDays: Number.isFinite(rangeDays) ? rangeDays : undefined,
        limit: Number.isFinite(limit) ? limit : undefined,
      });
    } catch (err) {
      return sendError(reply, err);
    }
  });
}
