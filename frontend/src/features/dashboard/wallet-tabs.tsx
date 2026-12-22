import Link from "next/link";

const tabs = [
  { href: "/dashboard/wallet", label: "Overview" },
  { href: "/dashboard/wallet/internal", label: "Demo Credits" },
  { href: "/dashboard/wallet/crypto", label: "Crypto" },
];

export function WalletTabs({ active }: { active: string }) {
  return (
    <nav aria-label="Wallets" className="no-scrollbar -mx-1 mb-5 flex gap-2 overflow-x-auto p-1">
      {tabs.map((tab) => (
        <Link key={tab.href} href={tab.href} aria-current={active === tab.href ? "page" : undefined}
          className="flex min-h-11 shrink-0 items-center rounded-full border border-gold/30 bg-black/40 px-5 font-bold text-paper transition hover:border-gold-bright aria-[current=page]:border-transparent aria-[current=page]:bg-[linear-gradient(180deg,#fbe6ae,#e0b65f_38%,#b98a37)] aria-[current=page]:text-[#241503]">
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
