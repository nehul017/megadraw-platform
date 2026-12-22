import Image from "next/image";
import { initials } from "@/lib/format";
import type { PublicUser } from "@/types/auth";

const accents: Record<string, string> = {
  emerald: "bg-accent/15 text-accent",
  violet: "bg-accent-2/20 text-violet-300",
  gold: "bg-gold/15 text-gold",
  sky: "bg-cyan/15 text-cyan",
  slate: "bg-surface-2 text-paper",
};

export function MemberAvatar({ user, photo }: { user: PublicUser; photo: string | null }) {
  const color = accents[user.avatarColor ?? "emerald"] ?? accents.emerald;
  return photo
    ? <Image unoptimized src={photo} width={64} height={64} alt="" className="size-16 shrink-0 rounded-xl object-cover ring-1 ring-white/15" />
    : <span aria-hidden className={`grid size-16 shrink-0 place-items-center rounded-xl text-xl font-semibold ring-1 ring-white/10 ${color}`}>{initials(user.fullName)}</span>;
}
