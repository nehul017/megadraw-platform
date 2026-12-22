import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/authenticate";
import { requireAdmin, requireWriteAdmin } from "../middleware/authorize";
import { Announcement, contentKinds } from "../models/announcement.model";
import { getPlatformSettings } from "../models/platform-settings.model";
import { recordAudit } from "../services/audit.service";
import { validate } from "../validators/validate";

const entry = z
  .object({
    kind: z.enum(contentKinds),
    key: z
      .string()
      .trim()
      .regex(/^[a-z0-9-]{1,64}$/),
    title: z.string().trim().min(1).max(120),
    body: z.string().trim().min(1).max(5000),
    published: z.boolean(),
  })
  .strict()
  .superRefine((v, ctx) => {
    const keys = {
      page: ["about", "terms", "privacy", "responsible-participation", "how-it-works"],
      template: ["system", "security", "table", "draw"],
      banner: ["home"],
    };
    if (v.kind !== "announcement" && v.kind !== "faq" && !keys[v.kind].includes(v.key)) {
      ctx.addIssue({ code: "custom", path: ["key"], message: "Unknown placement" });
    }
    if (
      (v.kind === "banner" || v.kind === "template") &&
      (v.title.length > 60 || v.body.length > 200)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["body"],
        message: "Use a 60 character title and 200 character body or less",
      });
    }
  });
const fields = "kind key title body published updatedAt -_id";
export const contentRouter = Router();
contentRouter.get("/", async (_req, res) => {
  const [settings, ...groups] = await Promise.all([
    getPlatformSettings(),
    ...(["banner", "announcement", "page", "faq"] as const).map((kind) =>
      Announcement.find({ published: true, kind })
        .select(fields)
        .sort({ updatedAt: -1 })
        .limit(30)
        .lean(),
    ),
  ]);
  res.json({
    success: true,
    data: {
      entries: groups.flat(),
      maintenanceMode: settings.maintenanceMode,
      announcement: settings.announcement,
      platformName:
        settings.platformName === "Aether" ? "MegaDraw" : settings.platformName,
      logoUrl: settings.logoUrl?.startsWith("https://") ? settings.logoUrl : "",
      supportEmail: settings.supportEmail,
      tagline: settings.tagline,
      allowSignups: settings.allowSignups,
    },
  });
});
contentRouter.use("/manage", authenticate, requireAdmin, requireWriteAdmin);
const page = z.object({ page: z.coerce.number().int().min(1).max(10000).default(1) });
contentRouter.get("/manage", validate(page, "query"), async (req, res) => {
  const { page: index } = page.parse(req.query);
  const [entries, total] = await Promise.all([
    Announcement.find()
      .sort({ updatedAt: -1 })
      .select(fields)
      .skip((index - 1) * 20)
      .limit(20)
      .lean(),
    Announcement.countDocuments(),
  ]);
  res.json({ success: true, data: { entries, total } });
});
contentRouter.put("/manage", validate(entry), async (req, res) => {
  const input = entry.parse(req.body);
  const { kind, key, published } = input;
  const editor = req.user!.id;
  const item = await Announcement.findOneAndUpdate(
    { kind, key },
    { $set: { ...input, editor } },
    { returnDocument: "after", upsert: true, runValidators: true },
  );
  await recordAudit({
    req,
    actorId: editor,
    action: "content.save",
    entityType: "announcement",
    entityId: item._id.toString(),
    metadata: { kind, key, published },
  });
  res.json({ success: true, data: { key } });
});
