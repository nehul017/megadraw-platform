import type { NextFunction, Request, Response } from "express";
import { getDrawDetail, listDrawHistory, listUpcomingDraws } from "../services/draws.service";
import { verifyDraw } from "../services/draw-engine.service";

function params<T>(req: Request) {
  return req.validated?.params as T;
}

function query<T>(req: Request) {
  return req.validated?.query as T;
}

export async function listUpcoming(req: Request, res: Response, next: NextFunction) {
  try {
    const q = query<{ limit?: number }>(req) ?? {};
    const items = await listUpcomingDraws(q.limit ?? 12);
    res.status(200).json({ success: true, data: { items } });
  } catch (error) {
    next(error);
  }
}

export async function listHistory(req: Request, res: Response, next: NextFunction) {
  try {
    const q = query<{ limit?: number }>(req) ?? {};
    const items = await listDrawHistory(q.limit ?? 24);
    res.status(200).json({ success: true, data: { items } });
  } catch (error) {
    next(error);
  }
}

export async function drawDetail(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = params<{ id: string }>(req);
    const data = await getDrawDetail(id);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function drawVerify(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = params<{ id: string }>(req);
    const report = await verifyDraw(id);
    res.status(200).json({ success: true, data: { report } });
  } catch (error) {
    next(error);
  }
}
