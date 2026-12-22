import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { allowedOrigins, env } from "../config/env";
import { app } from "../server";
import { Bid } from "../models/bid.model";
import { Draw } from "../models/draw.model";
import { LedgerTransaction } from "../models/ledger-transaction.model";
import { Participant } from "../models/participant.model";
import { PrizeAllocation } from "../models/prize-allocation.model";
import { Session } from "../models/session.model";
import { Settlement } from "../models/settlement.model";
import { Table } from "../models/table.model";
import { TableConfigVersion } from "../models/table-config-version.model";
import { User } from "../models/user.model";
import { WalletAccount } from "../models/wallet-account.model";
import { executeDraw, publishDraw, verifyAdminDraw } from "../services/draw-engine.service";
import { compensate, reconcile } from "../services/ledger.service";
import { computeAllocation, payoutIssues, settleDraw } from "../services/payout.service";
import { signAccessToken } from "../services/token.service";
import { tableSnapshot } from "../sockets/emit";
import { formatMinor, fromDecimal128, percentToBps, toMinor } from "../utils/money";
import type { UserRole } from "../types/user";

type Role = UserRole;

async function actor(name: string, role: Role = "user") {
  const user = await User.create({
    fullName: `Member ${name}`, username: name, email: `${name}@example.com`, role,
    mobileNumber: "5550000000", passwordHash: "test", termsAcceptedAt: new Date(),
    ageConfirmed: true, confirmedMinAge: 18, emailVerified: true, jurisdiction: "US",
    notificationPreferences: { email: false, inApp: false },
  });
  const jti = user.id;
  await Session.create({ userId: user._id, jti, refreshTokenHash: jti, expiresAt: new Date(Date.now() + 600000) });
  const token = signAccessToken({ sub: user.id, jti, role, emailVerified: true }, 600);
  const csrf = "a".repeat(48);
  const headers = {
    Origin: allowedOrigins[0], "x-csrf-token": csrf,
    Cookie: `${env.COOKIE_NAME}=${token}; ${env.CSRF_COOKIE_NAME}=${csrf}`,
  };
  return {
    user,
    get: (path: string) => request(app).get(`/api/v1${path}`).set(headers),
    post: (path: string) => request(app).post(`/api/v1${path}`).set(headers),
    patch: (path: string) => request(app).patch(`/api/v1${path}`).set(headers),
  };
}

const future = (minutes: number) => new Date(Date.now() + minutes * 60000).toISOString();

function tableBody(overrides: Record<string, unknown> = {}) {
  return {
    name: "Velvet Room", summary: "Demo-credit casino table", maxParticipants: 6, winnerCount: 2,
    drawScheduledAt: future(60), shape: "poker", theme: "royal", category: "vip",
    economy: {
      joiningFee: "10.00",
      bidding: { enabled: true, minBid: "5.00", maxBid: "50.00", defaultBid: "5.00", increment: "5.00", maxBidsPerUser: 2 },
      payout: { deductionPercent: 10, deductionLabel: "Demo house share", tiers: [
        { fromRank: 1, toRank: 1, percent: 70, label: "Champion" },
        { fromRank: 2, toRank: 2, percent: 30 },
      ] },
    },
    ...overrides,
  };
}

async function balance(userId: string) {
  const account = await WalletAccount.findOne({ userId, kind: "internal" }).orFail();
  return { available: formatMinor(fromDecimal128(account.available), 2), reserved: formatMinor(fromDecimal128(account.reserved), 2) };
}

async function funded(name: string) {
  const member = await actor(name);
  await member.post("/me/wallets/internal/demo-grant").expect(201);
  return member;
}

describe("money and payout rules", () => {
  it("parses decimals exactly and rejects excess precision", () => {
    expect(toMinor("12.34", 2)).toBe(1234n);
    expect(toMinor("0.000000000000000001", 18)).toBe(1n);
    expect(() => toMinor("1.001", 2)).toThrow(/decimal/);
    expect(() => toMinor("-1", 2)).toThrow();
    expect(formatMinor(5n, 2)).toBe("0.05");
    expect(percentToBps(12.5)).toBe(1250);
    expect(() => percentToBps(12.345)).toThrow(/two decimal/);
  });

  it("validates tier coverage, overlap and totals", () => {
    const example = [
      { fromRank: 1, toRank: 1, bps: 2000 }, { fromRank: 2, toRank: 2, bps: 1200 }, { fromRank: 3, toRank: 3, bps: 800 },
      { fromRank: 4, toRank: 10, bps: 3000 }, { fromRank: 11, toRank: 30, bps: 3000 },
    ];
    expect(payoutIssues(example, 30)).toEqual([]);
    expect(payoutIssues(example, 31)[0]).toMatch(/31/);
    expect(payoutIssues(example.slice(0, 4), 10)[0]).toMatch(/total 70\.00%/);
    expect(payoutIssues([{ fromRank: 1, toRank: 3, bps: 5000 }, { fromRank: 3, toRank: 4, bps: 5000 }], 4)[0]).toMatch(/overlap/);
    expect(payoutIssues([{ fromRank: 1, toRank: 1, bps: 5000 }, { fromRank: 3, toRank: 3, bps: 5000 }], 3)[0]).toMatch(/2-2/);
  });

  it("floors shares, reports the remainder and never over-allocates", () => {
    const tiers = [{ fromRank: 1, toRank: 1, bps: 2000 }, { fromRank: 2, toRank: 3, bps: 8000 }];
    const plan = computeAllocation(1001n, 150, tiers, 3);
    expect(plan.deduction).toBe(15n);
    expect(plan.distributable).toBe(986n);
    expect(plan.lines.map((l) => l.amount)).toEqual([197n, 394n, 394n]);
    expect(plan.allocated + plan.remainder).toBe(plan.distributable);
    expect(plan.remainder).toBe(1n);
  });
});

describe("admin table builder", () => {
  it("stores economy rules, rejects invalid payouts and locks them once registration starts", async () => {
    const admin = await actor("boss", "admin");
    await admin.post("/admin/tables").send(tableBody({ economy: { payout: { tiers: [{ fromRank: 1, toRank: 1, percent: 60 }] } } })).expect(400);
    await admin.post("/admin/tables").send(tableBody({ economy: { bidding: { enabled: true, minBid: "10", maxBid: "5" } } })).expect(400);
    await admin.post("/admin/tables").send(tableBody({ economy: { joiningFee: "1.234" } })).expect(400);
    const draft = await admin.post("/admin/tables").send(tableBody({ status: "draft" })).expect(201);
    const id = draft.body.data.table.id;
    expect(draft.body.data.table.economy).toMatchObject({ joiningFee: "10.00", enabled: true,
      bidding: { minBid: "5.00", maxBid: "50.00", maxBidsPerUser: 2 }, payout: { deductionPercent: 10 } });
    await admin.patch(`/admin/tables/${id}`).send({ economy: { joiningFee: "12.00" } }).expect(200);
    await admin.patch(`/admin/tables/${id}`).send({ status: "open" }).expect(200);
    const locked = await admin.patch(`/admin/tables/${id}`).send({ economy: { joiningFee: "1.00" } }).expect(409);
    expect(locked.body.message).toMatch(/locked/);
    await admin.patch(`/admin/tables/${id}`).send({ winnerCount: 3 }).expect(409);
    await admin.patch(`/admin/tables/${id}`).send({ summary: "Cosmetic edits stay permitted" }).expect(200);
    const versions = await admin.get(`/admin/tables/${id}/versions`).expect(200);
    expect(versions.body.data.versions.map((v: { version: number }) => v.version)).toEqual([4, 3, 2, 1]);
    expect(await TableConfigVersion.countDocuments({ tableId: id })).toBe(4);
    await expect(TableConfigVersion.updateOne({ tableId: id }, { version: 9 })).rejects.toThrow(/immutable/);
  });
});

describe("wallets", () => {
  it("keeps internal credits and crypto assets in separate accounts and ledgers", async () => {
    const member = await actor("alice");
    const wallets = (await member.get("/me/wallets").expect(200)).body.data;
    expect(wallets.internal).toMatchObject({ kind: "internal", asset: "DEMO_CREDIT", available: "0.00" });
    expect(wallets.crypto.map((c: { asset: { key: string } }) => c.asset.key)).toEqual(
      expect.arrayContaining(["BTC:bitcoin", "ETH:ethereum", "USDT:ethereum", "USDT:tron"]));
    expect(wallets.policy).toMatchObject({ conversionEnabled: false, cryptoParticipationEnabled: false, realMoneyPayoutsEnabled: false });

    await member.post("/me/wallets/internal/demo-grant").expect(201);
    await member.post("/me/wallets/internal/demo-grant").expect(409);
    const after = (await member.get("/me/wallets").expect(200)).body.data;
    expect(after.internal.available).toBe("1000.00");
    expect(after.crypto.every((c: { account: { available: string } }) => /^0\.0+$/.test(c.account.available))).toBe(true);

    const root = await actor("root", "super_admin");
    const deposit = await root.post("/admin/crypto/simulate-deposit")
      .send({ userId: member.user.id, asset: "ETH:ethereum", amount: "1.000000000000000001" }).expect(201);
    const confirmed = await root.post(`/admin/crypto/transfers/${deposit.body.data.transfer.id}/confirm`).send({ confirmations: 12 }).expect(200);
    expect(confirmed.body.data.transfer.status).toBe("confirmed");
    const final = (await member.get("/me/wallets").expect(200)).body.data;
    expect(final.internal.available).toBe("1000.00");
    expect(final.crypto.find((c: { asset: { key: string } }) => c.asset.key === "ETH:ethereum").account.available).toBe("1.000000000000000001");
    expect(final.crypto.find((c: { asset: { key: string } }) => c.asset.key === "USDT:ethereum").account.available).toBe("0.000000");
    const crypto = (await member.get("/me/transactions?kind=crypto").expect(200)).body.data.items;
    expect(crypto.map((t: { type: string }) => t.type)).toEqual(["CRYPTO_DEPOSIT_SIMULATED"]);
    const internal = (await member.get("/me/transactions?kind=internal").expect(200)).body.data.items;
    expect(internal.map((t: { type: string }) => t.type)).toEqual(["DEMO_CREDIT_GRANT"]);
    expect((await reconcile()).balanced).toBe(true);
  });

  it("restricts financial administration by role", async () => {
    const member = await actor("m1");
    const support = await actor("s1", "support");
    const moderator = await actor("mod", "moderator");
    const admin = await actor("adm", "admin");
    const root = await actor("sup", "super_admin");
    const credit = { userId: member.user.id, amount: "25.00", reason: "Tournament demo", idempotencyKey: randomUUID() };
    await member.get("/admin/wallets").expect(403);
    await support.get("/admin/transactions").expect(403);
    await moderator.get("/admin/wallets").expect(403);
    await admin.get("/admin/wallets").expect(200);
    await admin.post("/admin/wallets/credits").send(credit).expect(403);
    await root.post("/admin/wallets/credits").send(credit).expect(201);
    await root.post("/admin/wallets/credits").send(credit).expect(201);
    expect((await balance(member.user.id)).available).toBe("25.00");
    await root.post("/admin/wallets/credits").send({ ...credit, userId: admin.user.id, idempotencyKey: randomUUID() }).expect(404);
    await admin.post("/admin/crypto/simulate-deposit").send({ userId: member.user.id, asset: "BTC:bitcoin", amount: "1" }).expect(403);
    const compliance = await admin.get("/admin/compliance").expect(200);
    expect(Object.values(compliance.body.data.moneyFlags).every((v) => v === false)).toBe(true);
  });
});

describe("participation with demo credits", () => {
  async function openTable(overrides: Record<string, unknown> = {}) {
    const admin = await actor(`a${randomUUID().slice(0, 6)}`, "admin");
    const created = await admin.post("/admin/tables").send(tableBody(overrides)).expect(201);
    return { admin, table: created.body.data.table as { id: string; slug: string } };
  }

  it("reserves the joining fee and bid as distinct transactions and validates bid limits", async () => {
    const { table } = await openTable();
    const poor = await actor("poor");
    await poor.post(`/tables/${table.slug}/join`).send({}).expect(409);
    expect(await Participant.countDocuments({ tableId: table.id })).toBe(0);

    const member = await funded("bob");
    await member.post(`/tables/${table.slug}/join`).send({ bidAmount: "4.00" }).expect(400);
    await member.post(`/tables/${table.slug}/join`).send({ bidAmount: "55.00" }).expect(400);
    await member.post(`/tables/${table.slug}/join`).send({ bidAmount: "7.00" }).expect(400);
    const key = randomUUID();
    await member.post(`/tables/${table.slug}/join`).send({ bidAmount: "10.00", idempotencyKey: key }).expect(200);
    await member.post(`/tables/${table.slug}/join`).send({ bidAmount: "10.00", idempotencyKey: key }).expect(200);
    await member.post(`/tables/${table.slug}/join`).send({ bidAmount: "10.00" }).expect(409);
    expect(await balance(member.user.id)).toEqual({ available: "980.00", reserved: "20.00" });
    const types = (await member.get("/me/transactions").expect(200)).body.data.items.map((t: { type: string }) => t.type);
    expect(types).toEqual(["BID_RESERVE", "JOIN_FEE_RESERVE", "DEMO_CREDIT_GRANT"]);

    const bidKey = randomUUID();
    await member.post(`/tables/${table.slug}/bids`).send({ amount: "15.00", idempotencyKey: bidKey }).expect(201);
    await member.post(`/tables/${table.slug}/bids`).send({ amount: "15.00", idempotencyKey: bidKey }).expect(201);
    await member.post(`/tables/${table.slug}/bids`).send({ amount: "15.00", idempotencyKey: randomUUID() }).expect(409);
    expect(await Bid.countDocuments({ tableId: table.id })).toBe(2);
    const detail = (await member.get(`/tables/${table.slug}`).expect(200)).body.data;
    expect(detail.economyStats).toMatchObject({ estimatedPool: "35.00", bidCount: 2, estimated: true });
    expect(detail.membership.bids).toHaveLength(2);

    await member.post(`/tables/${table.slug}/leave`).expect(200);
    expect(await balance(member.user.id)).toEqual({ available: "1000.00", reserved: "0.00" });
    expect(await Bid.countDocuments({ tableId: table.id, status: "released" })).toBe(2);
    expect((await reconcile()).balanced).toBe(true);
  });

  it("never overbooks or double-charges under concurrent joins and bids", async () => {
    const { table } = await openTable({ maxParticipants: 3, winnerCount: 1, economy: { joiningFee: "10.00",
      bidding: { enabled: true, minBid: "5.00", maxBid: "5.00", maxBidsPerUser: 2 } } });
    await Participant.init();
    const members = await Promise.all(Array.from({ length: 8 }, (_, i) => funded(`race${i}`)));
    const results = await Promise.all(members.map((m) => m.post(`/tables/${table.slug}/join`).send({})));
    expect(results.filter((r) => r.status === 200)).toHaveLength(3);
    expect((await Table.findById(table.id))?.currentParticipants).toBe(3);
    const joined = members.filter((_, i) => results[i].status === 200);
    const charged = await LedgerTransaction.countDocuments({ type: "JOIN_FEE_RESERVE", state: "committed" });
    expect(charged).toBe(3);
    const bids = await Promise.all(Array.from({ length: 5 }, () =>
      joined[0].post(`/tables/${table.slug}/bids`).send({ amount: "5.00", idempotencyKey: randomUUID() })));
    expect(bids.filter((r) => r.status === 201)).toHaveLength(2);
    expect(await balance(joined[0].user.id)).toEqual({ available: "980.00", reserved: "20.00" });
    for (let i = 0; i < members.length; i += 1) {
      if (results[i].status !== 200) expect(await balance(members[i].user.id)).toEqual({ available: "1000.00", reserved: "0.00" });
    }
    expect((await reconcile()).balanced).toBe(true);
  });

  it("settles a published draw: captures stakes, deducts, allocates by tier and is idempotent", async () => {
    const { admin, table } = await openTable({ maxParticipants: 5, winnerCount: 2 });
    const members = await Promise.all(Array.from({ length: 4 }, (_, i) => funded(`p${i}`)));
    for (const [i, m] of members.entries()) {
      await m.post(`/tables/${table.slug}/join`).send(i < 2 ? { bidAmount: "5.00" } : {}).expect(200);
    }
    // Gross pool: 4 fees x 10 + 2 bids x 5 = 50.00; 10% deduction leaves 45.00.
    const past = new Date(Date.now() - 1000);
    await Participant.updateMany({ tableId: table.id }, { $set: { joinedAt: new Date(Date.now() - 5000) } });
    const draw = await Draw.findOne({ tableId: table.id }).orFail();
    await Draw.updateOne({ _id: draw._id }, { $set: { scheduledAt: past } });
    await Table.updateOne({ _id: table.id }, { $set: { drawScheduledAt: past, status: "closed", registrationOpen: false } });
    await executeDraw({ drawId: draw.id, actorId: admin.user.id });
    await verifyAdminDraw(draw.id, admin.user.id);
    await publishDraw(draw.id, admin.user.id);

    const settlement = await Settlement.findOne({ drawId: draw._id }).orFail();
    expect(settlement.status).toBe("completed");
    expect(fromDecimal128(settlement.grossPool)).toBe(5000n);
    expect(fromDecimal128(settlement.deduction)).toBe(500n);
    const allocations = await PrizeAllocation.find({ drawId: draw._id }).sort({ winnerNumber: 1 });
    expect(allocations.map((a) => fromDecimal128(a.amount))).toEqual([3150n, 1350n]);
    expect(allocations.every((a) => a.status === "credited_demo")).toBe(true);
    const winners = new Set(allocations.map((a) => String(a.userId)));
    for (const [i, m] of members.entries()) {
      const stake = i < 2 ? 1500n : 1000n;
      const prize = allocations.find((a) => String(a.userId) === m.user.id);
      const expected = 100000n - stake + (prize ? fromDecimal128(prize.amount) : 0n);
      expect(await balance(m.user.id)).toEqual({ available: formatMinor(expected, 2), reserved: "0.00" });
      expect(winners.has(m.user.id)).toBe(Boolean(prize));
    }
    const before = await LedgerTransaction.countDocuments();
    await settleDraw(draw.id);
    expect(await LedgerTransaction.countDocuments()).toBe(before);
    const pub = (await request(app).get(`/api/v1/draws/${draw.id}`).expect(200)).body.data;
    expect(pub.allocations).toHaveLength(2);
    expect(pub.allocations[0]).not.toHaveProperty("userId");
    expect(pub.settlement).toMatchObject({ grossPool: "50.00", deduction: "5.00", allocated: "45.00", roundingRemainder: "0.00" });
    expect((await reconcile()).balanced).toBe(true);
  });

  it("refunds every reservation when the table is cancelled", async () => {
    const { admin, table } = await openTable();
    const members = await Promise.all([funded("c1"), funded("c2")]);
    for (const m of members) await m.post(`/tables/${table.slug}/join`).send({ bidAmount: "20.00" }).expect(200);
    await admin.post(`/admin/tables/${table.id}/cancel`).send({ reason: "Venue closed" }).expect(200);
    for (const m of members) expect(await balance(m.user.id)).toEqual({ available: "1000.00", reserved: "0.00" });
    expect(await LedgerTransaction.countDocuments({ type: { $in: ["JOIN_FEE_RELEASE", "BID_RELEASE"] } })).toBe(4);
    expect((await reconcile()).balanced).toBe(true);
  });
});

describe("ledger integrity", () => {
  it("rejects edits to committed entries and compensates exactly once", async () => {
    const member = await funded("ledger");
    const grant = await LedgerTransaction.findOne({ type: "DEMO_CREDIT_GRANT" }).orFail();
    await expect(LedgerTransaction.updateOne({ _id: grant._id }, { $set: { memo: "edited" } })).rejects.toThrow(/immutable/);
    await expect(LedgerTransaction.updateOne({ _id: grant._id, state: "committed" }, { $set: { state: "failed" } })).rejects.toThrow(/immutable/);
    await expect(LedgerTransaction.deleteOne({ _id: grant._id })).rejects.toThrow(/immutable/);
    const root = await actor("auditor", "super_admin");
    await root.post(`/admin/transactions/${grant.id}/reverse`).send({ reason: "Granted in error" }).expect(201);
    await root.post(`/admin/transactions/${grant.id}/reverse`).send({ reason: "Granted in error" }).expect(201);
    expect(await LedgerTransaction.countDocuments({ type: "COMPENSATION" })).toBe(1);
    expect(await balance(member.user.id)).toEqual({ available: "0.00", reserved: "0.00" });
    await expect(compensate(grant.id, root.user.id, "again")).resolves.toBeTruthy();
    expect(await LedgerTransaction.countDocuments({ type: "COMPENSATION" })).toBe(1);
    const report = await reconcile();
    expect(report.balanced).toBe(true);
    expect(report.assets.find((a) => a.asset === "DEMO_CREDIT")?.net).toBe("0");
  });

  it("broadcasts only aggregate table data over sockets", async () => {
    const admin = await actor("sock", "admin");
    const created = await admin.post("/admin/tables").send(tableBody()).expect(201);
    const member = await funded("sockmember");
    await member.post(`/tables/${created.body.data.table.slug}/join`).send({ bidAmount: "5.00" }).expect(200);
    const snapshot = await tableSnapshot(created.body.data.table.id);
    expect(snapshot).toMatchObject({ currentParticipants: 1, bidCount: 1, estimatedPool: "15.00" });
    expect(Object.keys(snapshot ?? {}).sort()).toEqual([
      "bidCount", "currentParticipants", "drawScheduledAt", "estimatedPool", "maxParticipants",
      "registrationOpen", "serverTime", "status", "tableId",
    ]);
  });
});
