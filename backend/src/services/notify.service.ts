import { Announcement } from "../models/announcement.model";
import { Draw } from "../models/draw.model";
import { internalHref, Notification, notificationItem, ReminderClaim } from "../models/notification.model";
import { Participant } from "../models/participant.model";
import { PlatformSettings } from "../models/platform-settings.model";
import { Table } from "../models/table.model";
import { User } from "../models/user.model";
import { emitUserNotification } from "../sockets/emit";
import { sendNotificationEmail } from "./email.service";

type Category = "system" | "security" | "table" | "draw";

async function render(category: Category, title: string, body: string, href?: string) {
  const [template, policy] = await Promise.all([
    Announcement.findOne({ kind: "template", key: category, published: true }).select("title body").lean(),
    PlatformSettings.findOne({key:"singleton"}).select("inAppNotificationsEnabled emailNotificationsEnabled").lean(),
  ]);
  const interpolate = (text: string) =>
    text.replace(/\{\{(title|body)\}\}/g, (_, field) => field === "title" ? title : body).trim();
  return {
    policy,
    category,
    title: ((template && interpolate(template.title)) || title).slice(0, 140),
    body: ((template && interpolate(template.body)) || body).slice(0, 600),
    href: internalHref(href),
  };
}

type Message = Awaited<ReturnType<typeof render>>;
type Recipient = {
  _id: { toString(): string };
  email: string;
  notificationPreferences?: { inApp?: boolean; email?: boolean } | null;
};

async function deliver(user: Recipient, message: Message) {
  const userId = user._id.toString();
  const prefs = user.notificationPreferences;
  const {policy, ...payload}=message;
  const inApp = policy?.inAppNotificationsEnabled !== false && prefs?.inApp !== false;
  if (inApp) {
    const item = await Notification.create({ userId, ...payload });
    await emitUserNotification(userId, notificationItem(item));
  }
  const emailed = policy?.emailNotificationsEnabled !== false && prefs?.email !== false && await sendNotificationEmail(
    user.email, message.title, message.body, message.href,
  );
  return inApp || emailed;
}

export async function notify(
  userId: string, category: Category, title: string, body: string, href?: string,
) {
  try {
    const user = await User.findOne({ _id: userId, isActive: true })
      .select("email notificationPreferences").lean();
    if (!user) return false;
    return await deliver(user, await render(category, title, body, href));
  } catch {
    // Notification failures must not undo successful account or draw operations.
    console.error(`Could not deliver ${category} notification.`);
    return false;
  }
}

// The regular notification path intentionally skips inactive accounts. Keep
// a private inbox record for the suspended member to see on reinstatement.
export async function notifySeatRelease(userId: string, tableName: string) {
  const user = await User.findById(userId).select("notificationPreferences").lean();
  if (!user || user.notificationPreferences?.inApp === false) return;
  const { policy, ...message } = await render(
    "table", "Seat released", `Your seat at ${tableName} was released while your account was suspended.`,
    "/dashboard/my-tables",
  );
  if (policy?.inAppNotificationsEnabled !== false) await Notification.create({ userId, ...message });
}

export async function broadcast(title: string, body: string, href?: string) {
  const message = await render("system", title, body, href);
  const users = User.find({ isActive: true }).select("email notificationPreferences").lean().cursor();
  let sent = 0;
  await users.eachAsync(async (user) => {
    if (await deliver(user, message)) sent++;
  }, { parallel: 5 });
  return sent;
}

const reminderWindow = 15 * 60_000;

export async function sendUpcomingReminders(now = new Date()) {
  const draws = Draw.find({
    status: "scheduled",
    scheduledAt: { $gt: now, $lte: new Date(now.getTime() + reminderWindow) },
  }).select("tableId scheduledAt").lean().cursor();

  for await (const draw of draws) {
    const table = await Table.findOne({
      _id: draw.tableId, participationMode: "free",
      status: { $in: ["open", "almost_full", "full", "closed", "upcoming"] },
    }).select("name").lean();
    if (!table) continue;
    const message = await render(
      "draw", "Your draw starts soon",
      `${table.name} is scheduled for ${draw.scheduledAt.toUTCString()}.`,
      `/draws/${draw._id}`,
    );
    const prefix = `${draw._id}:${draw.scheduledAt.getTime()}:`;
    const members = Participant.find({ tableId: table._id, status: "active" })
      .select("userId").lean().cursor();
    await members.eachAsync(async (batch) => {
      const ids = batch.map(({ userId }) => userId.toString());
      const claims = await ReminderClaim.find({ _id: { $in: ids.map(id => prefix + id) } }).lean();
      const sent = new Set(claims.map(c => c._id));
      const remaining = ids.filter(id => !sent.has(prefix + id));
      if (!remaining.length) return;
      // Delivery may span several batches. Stop on a cancellation or reschedule.
      if (!await Draw.exists({ _id: draw._id, status: "scheduled", scheduledAt: draw.scheduledAt })) {
        return;
      }
      const users = User.find({ _id: { $in: remaining }, isActive: true })
        .select("email notificationPreferences").lean().cursor();
      await users.eachAsync(async (user) => {
        if (user.notificationPreferences?.inApp === false && user.notificationPreferences.email === false) return;
        const _id = prefix + user._id;
        const claim = await ReminderClaim.updateOne(
          { _id },
          { $setOnInsert: { expiresAt: new Date(draw.scheduledAt.getTime() + 86_400_000) } },
          { upsert: true },
        );
        if (!claim.upsertedCount) return;
        try {
          if (await deliver(user, message)) return;
        } catch {
          console.error("Could not deliver draw reminder.");
        }
        await ReminderClaim.deleteOne({ _id });
      }, { parallel: 5 });
    }, { batchSize: 100 });
  }
}

export function startNotificationWorker() {
  let running = false;
  async function tick() {
    if (running) return;
    running = true;
    try {
      await sendUpcomingReminders();
    } catch {
      console.error("Upcoming draw reminder scan failed.");
    } finally {
      running = false;
    }
  }
  void tick();
  const timer = setInterval(tick, 60_000);
  timer.unref();
  return () => clearInterval(timer);
}
