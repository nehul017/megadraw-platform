import { AppError } from "../utils/app-error";

// Future provider contracts only. No payment payloads, credentials or transport
// are accepted by the demo API, including when a legacy flag was set in Mongo.
export type RestrictedFeature = "paidEntry" | "deposit" | "withdrawal" | "wallet" | "payout" | "gateway";
export type Verification = "pending" | "approved" | "denied";
export interface ComplianceProvider {
  verifyAge(memberId:string, jurisdiction:string, minimumAge:number): Promise<Verification>;
  verifyIdentity(memberId:string, jurisdiction:string): Promise<Verification>;
  verifyLocation(memberId:string, jurisdiction:string): Promise<Verification>;
}
export interface FinancialProvider {
  authorize(feature:RestrictedFeature,memberId:string):Promise<never>;
}
export const demoProvider:FinancialProvider = Object.freeze({
  async authorize():Promise<never>{
    throw new AppError("Financial services are unavailable in demo mode",403);
  },
});
