export const site = {
  name: "MegaDraw",
  tagline: "Pick your table. Join the excitement.",
  description:
    "MegaDraw is a fun online casino-style game room. Pick a table, check the entry fee, join with demo credits and watch the draw. Demo credits only; real-money and crypto play are turned off.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "",
} as const;

export const navLinks = [
  { href: "/", label: "Home" },
  { href: "/tables", label: "Play Tables" },
  { href: "/dashboard/my-tables", label: "My Tables" },
  { href: "/draws", label: "Results" },
  { href: "/dashboard/wallet", label: "Wallet" },
  { href: "/help", label: "Help" },
] as const;

export const dashboardNavLinks = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/tables", label: "Explore Tables" },
  { href: "/dashboard/my-tables", label: "My Tables" },
  { href: "/dashboard/results", label: "Results" },
  { href: "/dashboard/notifications", label: "Notifications" },
  { href: "/dashboard/profile", label: "Profile" },
  { href: "/dashboard/security", label: "Security" },
  { href: "/dashboard/support", label: "Support" },
] as const;

export const adminNavLinks = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/tables", label: "Tables" },
  { href: "/admin/draws", label: "Draws" },
  { href: "/admin/results", label: "Results" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/notifications", label: "Notifications" },
  { href: "/admin/audit-logs", label: "Audit Log" },
  { href: "/admin/settings", label: "Settings" },
] as const;

export const footerLinks = {
  explore: [
    { href: "/", label: "Home" },
    { href: "/tables", label: "Play Tables" },
    { href: "/draws", label: "Upcoming Draws" },
    { href: "/draws#history", label: "Results" },
    { href: "/winners", label: "Winners" },
    { href: "/how-it-works", label: "How to Play" },
  ],
  platform: [
    { href: "/about", label: "About Us" },
    { href: "/faq", label: "Questions" },
    { href: "/contact", label: "Contact" },
    { href: "/help", label: "Help" },
  ],
  legal: [
    { href: "/terms", label: "Terms and Conditions" },
    { href: "/privacy", label: "Privacy Policy" },
    { href: "/responsible-participation", label: "Responsible Participation" },
    { href: "/risk-disclosure", label: "Risk Disclosure" },
  ],
} as const;

// Only destinations configured for this deployment are rendered.
export const socialLinks = [
  { key: "x", label: "X", href: process.env.NEXT_PUBLIC_SOCIAL_X_URL },
  { key: "instagram", label: "Instagram", href: process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM_URL },
  { key: "youtube", label: "YouTube", href: process.env.NEXT_PUBLIC_SOCIAL_YOUTUBE_URL },
  { key: "discord", label: "Discord", href: process.env.NEXT_PUBLIC_SOCIAL_DISCORD_URL },
].filter((link): link is { key: string; label: string; href: string } => /^https:\/\//.test(link.href ?? ""));
