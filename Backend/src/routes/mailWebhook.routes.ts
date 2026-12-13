import express, { Router } from "express";
import { autorizarBrevo, recibirBrevo, recibirResend } from "../controllers/mailWebhook.controller";

// Rutas públicas: no usan JWT, cada proveedor se autentica con su firma o token.
const router = Router();

router.post("/resend", express.raw({ type: "application/json" }), recibirResend);
router.post("/brevo", autorizarBrevo, express.json(), recibirBrevo);

export default router;
