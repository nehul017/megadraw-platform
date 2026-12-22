import type {
  EconomyStats, Membership, PrizeAllocation, Settlement, TableCategory, TableEconomy, TableShape, TableTheme,
} from "./finance";

export type TableStatus =
  | "draft"
  | "upcoming"
  | "open"
  | "almost_full"
  | "full"
  | "closed"
  | "drawing"
  | "completed"
  | "cancelled";

export type DrawStatus =
  | "scheduled"
  | "locked"
  | "processing"
  | "published"
  | "cancelled";

export interface PublicTable {
  id: string;
  name: string;
  slug: string;
  summary: string;
  description?: string;
  rules?: string;
  createdAt?: string;
  updatedAt?: string;
  bannerAccent?: "emerald" | "violet" | "gold" | "slate";
  featured?: boolean;
  maxParticipants: number;
  currentParticipants: number;
  winnerCount: number;
  status: TableStatus;
  registrationOpen: boolean;
  registrationOpensAt?: string | null;
  registrationClosesAt?: string | null;
  drawScheduledAt: string;
  visibility?: "public" | "unlisted";
  participationMode?: "free" | "paid";
  isSample: boolean;
  category?: TableCategory;
  shape?: TableShape;
  theme?: TableTheme;
  imageUrl?: string;
  eligibility?: string;
  minParticipants?: number | null;
  economy?: TableEconomy;
  configVersion?: number;
  financialLockedAt?: string | null;
}

export interface PublicDraw {
  id: string;
  identifier: string;
  tableName: string;
  tableId: string;
  scheduledAt: string;
  executedAt: string | null;
  publishedAt: string | null;
  verifiedAt?: string | null;
  status: DrawStatus;
  winnerCount: number;
  seedCommitment: string;
  seedReveal: string | null;
  participantsSnapshotHash: string | null;
  participantsSnapshotCount: number;
  isSample: boolean;
}

export interface PublicWinner {
  id: string;
  drawId?: string;
  token?: string | null;
  displayName: string;
  maskedIdentifier?: string;
  tableName: string;
  drawIdentifier: string;
  placement?: number;
  participantIndex?: number;
  publishedAt: string;
  isSample: boolean;
}

export interface PublicParticipant {
  id: string;
  seatNumber?: number;
  displayInitial: string;
  avatarColor: string;
  joinedAt: string;
  hasBid?: boolean;
}

export interface PlatformStats {
  registeredUsers: number;
  activeTables: number;
  completedDraws: number;
  totalWinners: number;
  isSample: boolean;
}

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  pages: number;
}

export interface PaginatedTables {
  items: PublicTable[];
  pagination: Pagination;
}

export interface PaginatedDraws {
  items: PublicDraw[];
  pagination: Pagination;
}

export interface DashboardData {
  user: import("./auth").PublicUser;
  joinedTables: PublicTable[];
  availableTables: PublicTable[];
  upcomingDraws: PublicDraw[];
  recentResults: PublicWinner[];
  myWins: PublicWinner[];
  stats: {
    tablesJoined: number;
    wins: number;
    upcomingDraws: number;
  };
  unreadNotifications: number;
  notifications: import("./auth").NotificationItem[];
}

export interface TableDetailsData {
  table: PublicTable;
  economyStats?: EconomyStats;
  membership?: Membership | null;
  allocations?: PrizeAllocation[];
  latestDraw: PublicDraw | null;
  recentDraws: Array<{ draw: PublicDraw; winners: PublicWinner[] }>;
  participantCount: number;
  isJoined: boolean;
}

export interface DrawDetailData {
  draw: PublicDraw;
  table: { id: string; name: string; slug: string; summary: string } | null;
  results: PublicWinner[];
  economy?: TableEconomy | null;
  settlement?: Settlement | null;
  allocations?: PrizeAllocation[];
}

export interface VerificationReport {
  drawId: string;
  identifier: string;
  verified: boolean;
  reason: string;
  seedCommitment: string;
  seedReveal: string;
  computedCommitment: string;
  participantsSnapshotHash: string;
  participantsSnapshotCount: number;
  winnerCount: number;
  computedWinners: number[];
  storedWinners: number[];
  matches: boolean;
}
