import type {FastifyInstance} from "fastify";
import {requireAuth} from "../middleware/auth.js";
import {sendError} from "../auth/auth.controller.js";
import {
  confirmMint,
  createPayment,
  getPayment,
  listPayments,
  redeemPayment,
  transferPayment,
} from "./payments.service.js";

export async function paymentsRoutes(app: FastifyInstance) {
  /** List payments for the authenticated wallet (owner or creator). */
  app.get<{Querystring: {status?: string}}>("/payments", {preHandler: requireAuth}, async (req, reply) => {
    try {
      if (!req.user) return reply.code(401).send({error: "unauthorized"});
      return await listPayments(req.user.sub, req.query.status);
    } catch (err) {
      return sendError(reply, err);
    }
  });

  app.get<{Params: {id: string}}>("/payments/:id", {preHandler: requireAuth}, async (req, reply) => {
    try {
      if (!req.user) return reply.code(401).send({error: "unauthorized"});
      return await getPayment(req.user.sub, req.params.id);
    } catch (err) {
      return sendError(reply, err);
    }
  });

  /** Create payment after deposit (pass tokenId when depositTo already minted). */
  app.post<{
    Body: {
      amount?: string;
      tokenSymbol?: string;
      commitment?: string;
      depositId?: string;
      depositTxHash?: string;
      tokenId?: string;
      mintTxHash?: string;
      encryptedNote?: string;
      network?: string;
      recipientWallet?: string;
    };
  }>("/payments", {preHandler: requireAuth}, async (req, reply) => {
    try {
      if (!req.user) return reply.code(401).send({error: "unauthorized"});
      const payment = await createPayment({
        userId: req.user.sub,
        amount: req.body?.amount,
        tokenSymbol: req.body?.tokenSymbol,
        commitment: req.body?.commitment,
        depositId: req.body?.depositId,
        depositTxHash: req.body?.depositTxHash,
        tokenId: req.body?.tokenId,
        mintTxHash: req.body?.mintTxHash,
        encryptedNote: req.body?.encryptedNote,
        network: req.body?.network,
        recipientWallet: req.body?.recipientWallet,
      });
      return reply.code(201).send(payment);
    } catch (err) {
      return sendError(reply, err);
    }
  });

  /** Confirm NFT mint. */
  app.post<{
    Params: {id: string};
    Body: {tokenId: string; mintTxHash?: string};
  }>("/payments/:id/mint", {preHandler: requireAuth}, async (req, reply) => {
    try {
      if (!req.user) return reply.code(401).send({error: "unauthorized"});
      return await confirmMint({
        userId: req.user.sub,
        paymentId: req.params.id,
        tokenId: req.body?.tokenId,
        mintTxHash: req.body?.mintTxHash,
      });
    } catch (err) {
      return sendError(reply, err);
    }
  });

  /** Transfer certificate to another user. */
  app.post<{
    Params: {id: string};
    Body: {
      toWallet?: string;
      toUsername?: string;
      transferTxHash?: string;
      message?: string;
    };
  }>("/payments/:id/transfer", {preHandler: requireAuth}, async (req, reply) => {
    try {
      if (!req.user) return reply.code(401).send({error: "unauthorized"});
      return await transferPayment({
        userId: req.user.sub,
        paymentId: req.params.id,
        toWallet: req.body?.toWallet,
        toUsername: req.body?.toUsername,
        transferTxHash: req.body?.transferTxHash,
        message: req.body?.message,
      });
    } catch (err) {
      return sendError(reply, err);
    }
  });

  /** Redeem / burn certificate. */
  app.post<{
    Params: {id: string};
    Body: {redeemTxHash?: string};
  }>("/payments/:id/redeem", {preHandler: requireAuth}, async (req, reply) => {
    try {
      if (!req.user) return reply.code(401).send({error: "unauthorized"});
      return await redeemPayment({
        userId: req.user.sub,
        paymentId: req.params.id,
        redeemTxHash: req.body?.redeemTxHash,
      });
    } catch (err) {
      return sendError(reply, err);
    }
  });
}
