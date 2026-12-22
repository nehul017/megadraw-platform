import { Types } from "mongoose";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { Draw } from "../models/draw.model";
import { DrawResult } from "../models/draw-result.model";
import { MemberPreference } from "../models/member-preference.model";
import { Participant } from "../models/participant.model";
import { Table } from "../models/table.model";
import { User } from "../models/user.model";
import { app } from "../server";
import { getDashboard, getMyParticipation, getMyResults } from "../services/table.service";

async function table() {
  return Table.create({
    name: "Member test", slug: "member-test", summary: "Test entry",
    maxParticipants: 12, winnerCount: 1, drawScheduledAt: new Date(Date.now() + 86_400_000),
  });
}

describe("member dashboard", () => {
  it("keeps real seats and verified outcomes visible on development tables", async () => {
    const member = new Types.ObjectId();
    const demo = await table();
    await Table.updateOne({ _id: demo.id }, { isSample: true, currentParticipants: 1 });
    const seat = await Participant.create({ tableId: demo.id, userId: member });
    expect((await getDashboard(String(member))).stats.tablesJoined).toBe(1);
    expect(await getMyParticipation(String(member))).toMatchObject([{ table: { isSample: true } }]);
    const now = new Date();
    const draw = await Draw.create({
      tableId: demo.id, identifier: "DEMO-VERIFIED", scheduledAt: now,
      publishedAt: now, verifiedAt: now, status: "published", isSample: true,
      winnerCountSnapshot: 1, participantsSnapshotHash: "verified",
      frozen: { entries: [{ userId: member, participantId: seat.id, token: "demo-entry" }], indices: [0] },
    });
    await DrawResult.create({
      drawId: draw.id, userId: member, tableId: demo.id, displayName: "Demo member",
      placement: 1, participantIndex: 0, publishedAt: now, isSample: true,
    });
    expect(await getMyResults(String(member))).toMatchObject([{ placement: 1, drawIdentifier: "DEMO-VERIFIED" }]);
  });

  it("uses frozen entries for wins and non-wins without exposing unpublished draws or other members", async () => {
    const userId = new Types.ObjectId();
    const other = new Types.ObjectId();
    const { _id: tableId } = await table();
    await Participant.create({ userId, tableId, status: "withdrawn" });
    const now = new Date();
    const draws = await Promise.all(Array.from({ length: 15 }, (_, i) => Draw.create({
      tableId, identifier: `MEMBER-${i}`, scheduledAt: now, publishedAt: now,
      status: i === 13 ? "cancelled" : "published",
      isSample: i === 14,
      winnerCountSnapshot: 1, participantsSnapshotHash: `proof-${i}`,
      frozen: {
        entries: [{
          userId: i === 12 ? other : userId, participantId: new Types.ObjectId(), token: `entry-${i}`,
        }],
        indices: [0],
      },
    })));
    await DrawResult.create(draws.slice(0, 11).map((draw) => ({
      drawId: draw._id, userId, tableId, displayName: "Member", placement: 1,
      participantIndex: 0, publishedAt: now,
    })));
    const results = await getMyResults(userId.toString());
    expect(results).toHaveLength(12);
    expect(results.find((result) => result.drawIdentifier === "MEMBER-11")).toMatchObject({
      placement: null, snapshotHash: "proof-11",
    });
    expect(JSON.stringify(results)).not.toContain("entry-");
    const dashboard = await getDashboard(userId.toString());
    expect(dashboard.stats).toEqual({ tablesJoined: 0, wins: 11, completedDraws: 12, upcomingDraws: 0 });
    expect(dashboard.recentResults).toHaveLength(5);
  });

  it("persists private preferences and enforces a confirmed break that cannot be shortened", async () => {
    const agent = request.agent(app);
    const csrf = async () => ({
      Origin: "http://localhost:3000",
      "x-csrf-token": (await agent.get("/api/v1/auth/csrf").expect(200)).body.data.csrfToken,
    });
    await agent.get("/api/v1/me/preferences").expect(401);
    const signupHeaders = await csrf();
    const registered = await agent.post("/api/v1/auth/register").set(signupHeaders).send({
      fullName: "Test Member", email: "member@example.org", mobileNumber: "+15550102030",
      password: "Test1234!", confirmPassword: "Test1234!", termsAccepted: true,
      ageConfirmed: true, jurisdiction: "IN",
    }).expect(201);
    const userId = registered.body.data.user.id;
    await User.updateOne({ _id: userId }, { $set: { emailVerified: true } });
    const headers = await csrf();
    const initial = await agent.get("/api/v1/me/preferences").expect(200);
    expect(initial.body.data).toMatchObject({ mobileVerified: false, photo: null, pausedUntil: null });
    const settings = "/api/v1/me/preferences";
    const pause = "/api/v1/me/self-exclusion";
    await agent.patch(settings).set(headers).send({ photo: "https://example.org/invalid" }).expect(400);
    await agent.patch(settings).set(headers).send({ mobileVerified: true }).expect(400);
    // A 1px JPEG generated locally, not a remote URL or executable file.
    const photo = "data:image/jpeg;base64,/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAgf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwC6ASMP/9k=";
    await agent.patch(settings).set(headers).send({ photo, hideContactDetails: false, reduceMotion: true }).expect(200);
    expect((await agent.get(settings).expect(200)).body.data.photo).toBe(photo);
    await agent.patch(settings).set(headers).send({ photo: null }).expect(200);
    await agent.post(pause).set(headers).send({ days: 7, confirm: false }).expect(400);
    const started = await agent.post(pause).set(headers).send({ days: 7, confirm: true }).expect(200);
    const until = started.body.data.pausedUntil;
    expect(Date.parse(until)).toBeGreaterThan(Date.now() + 6 * 86_400_000);
    await agent.post(pause).set(headers).send({ days: 1, confirm: true }).expect(200);
    await agent.patch(settings).set(headers).send({ pausedUntil: null }).expect(400);
    const saved = await agent.get(settings).expect(200);
    expect(saved.body.data).toMatchObject({ photo: null, pausedUntil: until, hideContactDetails: false, reduceMotion: true });
    expect(await MemberPreference.countDocuments({ userId })).toBe(1);
    const feed = await agent.get("/api/v1/me/activity").expect(200);
    expect(feed.body.data.items[0]).toMatchObject({ action: "user.participation.pause" });
    expect(feed.body.data.items[0]).not.toHaveProperty("metadata");
    await table();
    const join = await agent.post("/api/v1/tables/member-test/join").set(headers).expect(403);
    expect(join.body.message).toMatch(/break/i);
    expect(await Participant.countDocuments({ userId })).toBe(0);
  });
});
