import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import {
  changeStatus, createTicket, getTicket, listTickets, replyToTicket,
} from "../controllers/support.controller";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import {
  contactBody, guestAccess, guestReplyBody, replyBody, statusBody, ticketBody, ticketParams, ticketQuery,
} from "../validators/support.validators";
import { validate } from "../validators/validate";

function limitRequests(limit: number, byAccount = false) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    ...(byAccount && { keyGenerator: (req) => req.user!.id }),
    message: { success: false, message: "Too many support requests. Please try again later." },
  });
}

export const supportRouter = Router();
supportRouter.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

const guestAccessLimit = limitRequests(30);
supportRouter.post("/contact", limitRequests(5), validate(contactBody), createTicket("guest"));
supportRouter.post("/contact/thread", guestAccessLimit, validate(guestAccess), getTicket("guest"));
supportRouter.post("/contact/replies", guestAccessLimit, validate(guestReplyBody), replyToTicket("guest"));

supportRouter.use(authenticate);
const params = validate(ticketParams, "params");
const query = validate(ticketQuery, "query");
supportRouter.get("/tickets", query, listTickets("member"));
supportRouter.post("/tickets", limitRequests(10, true), validate(ticketBody), createTicket("member"));
supportRouter.get("/tickets/:reference", params, getTicket("member"));
supportRouter.post("/tickets/:reference/replies", limitRequests(30, true), params,
  validate(replyBody), replyToTicket("member"));

const staffLimit = limitRequests(100, true);
supportRouter.use("/admin", authorize("support", "admin", "super_admin"));
supportRouter.get("/admin/tickets", query, listTickets("staff"));
supportRouter.get("/admin/tickets/:reference", params, getTicket("staff"));
supportRouter.post("/admin/tickets/:reference/replies", staffLimit, params,
  validate(replyBody), replyToTicket("staff"));
supportRouter.patch("/admin/tickets/:reference/status", staffLimit, params,
  validate(statusBody), changeStatus);
