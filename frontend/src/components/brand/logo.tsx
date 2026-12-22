"use client";

import {createContext, useContext, useState} from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { site } from "@/lib/site";

export const Brand = createContext<{name:string;logoUrl:string}>({name:site.name,logoUrl:""});

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={cn("h-9 w-9", className)}
      aria-hidden="true"
    >
      <path fill="#18d69a" d="M0 34 9 6h8l4 13L31 6h9l-9 28h-8l5-15-10 12-5-12-5 15Z"/>
      <path fill="#9affdf" d="m9 6 4 13 5 12 3-12-4-13Z"/>
    </svg>
  );
}

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  const {name, logoUrl} = useContext(Brand);
  const [failed,setFailed] = useState(false);
  return (
    <Link href="/" aria-label={`${name} home`} className={cn("group flex min-w-0 items-center gap-2.5", className)}>
      {logoUrl && !failed ? <Image unoptimized src={logoUrl} width={36} height={36} alt="" referrerPolicy="no-referrer" className="size-9 object-contain" onError={()=>setFailed(true)}/> : <LogoMark />}
      {!compact ? (
        <span className="font-display max-w-44 truncate text-[1.6rem] font-bold text-paper">
          {name===site.name ? <>Mega<span className="gold-text">Draw</span></> : name}
        </span>
      ) : null}
    </Link>
  );
}
