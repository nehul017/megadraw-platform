import Image from "next/image";
import { avatarColors } from "@/components/casino/seats";
import { initials } from "@/lib/format";
import type { PublicUser } from "@/types/auth";

export function MemberAvatar({ user, photo }: { user: PublicUser; photo: string | null }) {
  const color = avatarColors[user.avatarColor ?? "emerald"] ?? avatarColors.emerald;
  return photo
    ? <Image unoptimized src={photo} width={72} height={72} alt="" className="size-18 shrink-0 rounded-full border-2 border-gold-bright object-cover" />
    : (
      <span aria-hidden className="grid size-18 shrink-0 place-items-center rounded-full border-2 border-gold-bright text-2xl font-extrabold text-[#0b0f0c]"
        style={{ background: `radial-gradient(circle at 32% 26%, #fff 0 6%, ${color} 42%, color-mix(in srgb, ${color} 52%, #000))` }}>
        {initials(user.fullName)}
      </span>
    );
}
