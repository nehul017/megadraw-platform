import { memberPreferences } from "@/features/dashboard/member";

export default async function MemberLayout({ children }: { children: React.ReactNode }) {
  const preferences = await memberPreferences().catch(() => null);
  return (
    <div className={preferences?.reduceMotion
      ? "[&_*]:animate-none! [&_*]:transition-none! [&_*::after]:animate-none! [&_*::before]:animate-none!"
      : undefined}>
      {children}
    </div>
  );
}
