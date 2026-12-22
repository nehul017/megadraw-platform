import { Table } from "../models/table.model";
import { User } from "../models/user.model";
import { hashPassword } from "./password.service";
import { randomBytes } from "node:crypto";
import { env } from "../config/env";
import { Participant } from "../models/participant.model";
import { scheduleDraw } from "./draw-engine.service";
import { ensureCryptoAssets } from "../models/crypto-asset.model";
import { normalizeEconomy, type EconomyInput } from "./economy";

function hoursFromNow(hours: number) {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

const sampleTables = [
  {
    name: "Helix Circle",
    slug: "helix-circle",
    summary:
      "A 100-seat flagship table with thirty cryptographically-selected placements.",
    description:
      "Our flagship preview table. Each draw selects thirty participants using a server-sealed CSPRNG. Placements are recorded with a draw identifier and an independently verifiable snapshot hash.",
    bannerAccent: "emerald" as const,
    maxParticipants: 100,
    winnerCount: 30,
    currentParticipants: 42,
    status: "open" as const,
    registrationOpen: true,
    drawScheduledAt: hoursFromNow(58),
  },
  {
    name: "Meridian Room",
    slug: "meridian-room",
    summary:
      "Compact evening table. Reserve one of the last seats before registration closes.",
    description: "A smaller evening table with a short registration window.",
    bannerAccent: "violet" as const,
    maxParticipants: 50,
    winnerCount: 10,
    currentParticipants: 44,
    status: "almost_full" as const,
    registrationOpen: true,
    drawScheduledAt: hoursFromNow(18),
  },
  {
    name: "North Table",
    slug: "north-table",
    summary:
      "Weekly table for frequent, clearly published, independently verifiable results.",
    description:
      "Lower capacity, faster cadence. Great for demoing the live draw experience.",
    bannerAccent: "gold" as const,
    maxParticipants: 24,
    winnerCount: 5,
    currentParticipants: 18,
    status: "open" as const,
    registrationOpen: true,
    drawScheduledAt: hoursFromNow(30),
  },
  {
    name: "Atlas Draw",
    slug: "atlas-draw",
    summary: "A larger draw with room for two hundred participants.",
    description: "One place per member. Follow the schedule for updates.",
    bannerAccent: "slate" as const,
    maxParticipants: 200,
    winnerCount: 40,
    currentParticipants: 176,
    status: "almost_full" as const,
    registrationOpen: true,
    drawScheduledAt: hoursFromNow(96),
  },
];

export async function seedSampleCatalog() {
  if (
    env.NODE_ENV !== "development" ||
    process.env.SEED_DEMO === "false" ||
    (await Table.exists({}))
  )
    return;
  const passwordHash = await hashPassword(randomBytes(48).toString("hex"));
  const count = Math.max(...sampleTables.map((t) => t.currentParticipants));
  const users = await User.insertMany(
    Array.from({ length: count }, (_, index) => ({
      fullName: `Demo Member ${index + 1}`,
      email: `member-${index + 1}@megadraw.invalid`,
      mobileNumber: "0000000000",
      passwordHash,
      ageConfirmed: true,
      confirmedMinAge: 18,
      emailVerified: true,
      termsAcceptedAt: new Date(),
      jurisdiction: "US",
      notificationPreferences: { email: false, inApp: false },
    })),
  );
  for (const [index, input] of sampleTables.entries()) {
    const table = await Table.create({
      ...input,
      isSample: true,
      featured: index !== 3,
      registrationClosesAt: input.drawScheduledAt,
    });
    await Participant.insertMany(
      users.slice(0, input.currentParticipants).map((user) => ({
        tableId: table._id,
        userId: user._id,
      })),
    );
    await scheduleDraw({
      tableId: String(table._id),
      scheduledAt: table.drawScheduledAt,
      isSample: true,
    });
  }
}

const casinoTables: Array<{
  name: string; slug: string; summary: string; maxParticipants: number; winnerCount: number; hours: number;
  shape: "circle" | "oval" | "poker" | "vip"; theme: "emerald" | "gold" | "midnight" | "crimson";
  category: "classic" | "vip" | "high_roller" | "community"; economy: EconomyInput;
}> = [
  {
    name: "Royal Velvet VIP", slug: "royal-velvet-vip", shape: "vip", theme: "gold", category: "vip",
    summary: "Twelve-seat VIP table with demo-credit joining fee, sealed bids and three ranked payouts.",
    maxParticipants: 12, winnerCount: 3, hours: 52,
    economy: {
      joiningFee: "25.00",
      bidding: { enabled: true, minBid: "10.00", maxBid: "100.00", defaultBid: "10.00", increment: "5.00", maxBidsPerUser: 3 },
      payout: { deductionPercent: 5, deductionLabel: "Demo house share", tiers: [
        { fromRank: 1, toRank: 1, percent: 50, label: "Grand" },
        { fromRank: 2, toRank: 2, percent: 30, label: "Second" },
        { fromRank: 3, toRank: 3, percent: 20, label: "Third" },
      ] },
    },
  },
  {
    name: "Emerald Oval", slug: "emerald-oval", shape: "oval", theme: "emerald", category: "classic",
    summary: "Classic eight-seat felt table. A flat joining fee and two winners.",
    maxParticipants: 8, winnerCount: 2, hours: 30,
    economy: { joiningFee: "10.00", payout: { tiers: [
      { fromRank: 1, toRank: 1, percent: 70, label: "Winner" }, { fromRank: 2, toRank: 2, percent: 30, label: "Runner-up" },
    ] } },
  },
  {
    name: "Midnight Poker Lounge", slug: "midnight-poker-lounge", shape: "poker", theme: "midnight", category: "high_roller",
    summary: "Ten-seat poker-room table with optional bids and a shared tier for third and fourth place.",
    maxParticipants: 10, winnerCount: 4, hours: 74,
    economy: {
      joiningFee: "5.00",
      bidding: { enabled: true, minBid: "5.00", maxBid: "25.00", defaultBid: "5.00", increment: "5.00", maxBidsPerUser: 2 },
      payout: { tiers: [
        { fromRank: 1, toRank: 1, percent: 40, label: "Champion" }, { fromRank: 2, toRank: 2, percent: 25, label: "Second" },
        { fromRank: 3, toRank: 4, percent: 35, label: "Places 3–4" },
      ] },
    },
  },
  {
    name: "Crimson Circle", slug: "crimson-circle", shape: "circle", theme: "crimson", category: "community",
    summary: "Free community table. No joining fee, one verifiable winner.",
    maxParticipants: 6, winnerCount: 1, hours: 20, economy: {},
  },
];

// Development-only demo-credit tables. Seats start empty so every stake is a
// real ledger reservation made by a signed-in member.
export async function seedCasinoTables() {
  if (env.NODE_ENV !== "development" || process.env.SEED_DEMO === "false") return;
  await ensureCryptoAssets();
  for (const input of casinoTables) {
    if (await Table.exists({ slug: input.slug })) continue;
    const drawScheduledAt = hoursFromNow(input.hours);
    const { hours: _hours, economy, ...fields } = input;
    const table = await Table.create({
      ...fields, isSample: true, featured: true, status: "open", registrationOpen: true,
      registrationClosesAt: drawScheduledAt, drawScheduledAt, financialLockedAt: new Date(),
      bannerAccent: input.theme === "gold" ? "gold" : input.theme === "emerald" ? "emerald" : input.theme === "midnight" ? "slate" : "violet",
      economy: normalizeEconomy(economy, { winnerCount: input.winnerCount, closesAt: drawScheduledAt }),
      rules: "Demo credits only. Credits have no monetary value and cannot be withdrawn or exchanged.",
    });
    await scheduleDraw({ tableId: String(table._id), scheduledAt: drawScheduledAt, isSample: true });
  }
}
