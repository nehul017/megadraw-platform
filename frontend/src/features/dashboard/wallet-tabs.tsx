import Link from "next/link";

const tabs = [
  { href: "/dashboard/wallet", label: "My Balance" },
  { href: "/dashboard/wallet/internal", label: "Demo Credits" },
  { href: "/dashboard/wallet/crypto", label: "Crypto" },
];

export function WalletTabs({ active }: { active: string }) {
  return (
    <nav aria-label="Wallets" className="mb-6 flex flex-wrap gap-2">
      {tabs.map((tab) => (
        <Link key={tab.href} href={tab.href} aria-current={active === tab.href ? "page" : undefined}
          className="flex min-h-11 items-center rounded-full border-2 border-line bg-black/30 px-5 text-base font-bold text-mist hover:text-paper aria-[current=page]:border-gold/60 aria-[current=page]:bg-gold/15 aria-[current=page]:text-gold-bright">
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
