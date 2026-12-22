import type { Types } from "mongoose";
import { Bid } from "../models/bid.model";
import { Participant } from "../models/participant.model";
import { INTERNAL_ASSET, INTERNAL_DECIMALS } from "../models/wallet-account.model";
import { formatMinor, fromDecimal128 } from "../utils/money";

// Aggregate figures only; individual stakes and balances are never public.
export async function tableEconomyStats(tableId: Types.ObjectId) {
  const [fees, bids] = await Promise.all([
    Participant.aggregate<{ total: unknown; paid: number }>([
      { $match: { tableId, status: "active", joiningFeeTxId: { $ne: null } } },
      { $group: { _id: null, total: { $sum: "$joiningFee" }, paid: { $sum: 1 } } },
    ]),
    Bid.aggregate<{ total: unknown; count: number }>([
      { $match: { tableId, status: { $in: ["reserved", "captured"] }, reserveTxId: { $ne: null } } },
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
  ]);
  const feeTotal = fromDecimal128(fees[0]?.total);
  const bidTotal = fromDecimal128(bids[0]?.total);
  return {
    currency: INTERNAL_ASSET,
    estimated: true as const,
    joiningFeesReserved: formatMinor(feeTotal, INTERNAL_DECIMALS),
    bidsReserved: formatMinor(bidTotal, INTERNAL_DECIMALS),
    estimatedPool: formatMinor(feeTotal + bidTotal, INTERNAL_DECIMALS),
    bidCount: bids[0]?.count ?? 0,
  };
}
