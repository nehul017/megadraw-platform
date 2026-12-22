"use client";

import {createContext, useContext, useState} from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { site } from "@/lib/site";

export const Brand = createContext<{name:string;logoUrl:string}>({name:site.name,logoUrl:""});

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("size-10 shrink-0", className)} aria-hidden="true">
      <circle cx="24" cy="24" r="23" fill="#d4a955" />
      <circle cx="24" cy="24" r="21.4" fill="#0a3323" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <rect key={deg} x="21.6" y="1.6" width="4.8" height="6" rx="1" fill="#f5d998" transform={`rotate(${deg} 24 24)`} />
      ))}
      <circle cx="24" cy="24" r="14.6" fill="#0b6b46" stroke="#d4a955" strokeWidth="1.2" />
      <path d="M15.5 31V17.4h3.6l4.9 7.4 4.9-7.4h3.6V31h-3.7v-7.6L24 30.6l-4.8-7.2V31Z" fill="#fbe6ae" />
    </svg>
  );
}

export function Logo({ className, compact = false, href = "/" }: { className?: string; compact?: boolean; href?: string }) {
  const { name, logoUrl } = useContext(Brand);
  const [failed, setFailed] = useState(false);
  return (
    <Link href={href} aria-label={`${name} home`} className={cn("flex min-w-0 items-center gap-2.5", className)}>
      {logoUrl && !failed ? (
        <Image unoptimized src={logoUrl} width={40} height={40} alt="" referrerPolicy="no-referrer" className="size-10 object-contain" onError={() => setFailed(true)} />
      ) : <LogoMark />}
      {!compact && <span className="max-w-44 truncate font-marquee text-[1.45rem] leading-none text-gold-bright max-[430px]:text-[1.1rem]">{name}</span>}
    </Link>
  );
}
