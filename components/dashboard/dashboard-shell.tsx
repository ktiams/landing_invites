"use client";
import { useState } from "react";
import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Home, LogOut, Menu, Settings, Sparkles, Users, X } from "lucide-react";
import { Logo } from "@/components/brand-mark";
import { LocaleSwitcher } from "@/components/marketing/locale-switcher";
import { DashboardAmbientBackground } from "@/components/dashboard/dashboard-ambient-background";
import { cn } from "@/lib/utils";
import type { Locale } from "@/lib/i18n/config";
type Labels = { overview:string; events:string; team:string; settings:string; signOut:string };
export function DashboardShell({children,locale,labels,email,signOut}:{children:React.ReactNode;locale:Locale;labels:Labels;email?:string;signOut:()=>Promise<void>}) {
  const pathname=usePathname(); const [open,setOpen]=useState(false);
  const links:Array<{href:Route;label:string;icon:typeof Home;exact?:boolean}>=[{href:"/dashboard",label:labels.overview,icon:Home,exact:true},{href:"/dashboard/events",label:labels.events,icon:CalendarDays},{href:"/dashboard/team",label:labels.team,icon:Users},{href:"/dashboard/settings",label:labels.settings,icon:Settings}];
  const navigation=<nav className="dashboard-nav" aria-label="Dashboard">{links.map(({href,label,icon:Icon,exact})=>{const active=exact?pathname===href:pathname.startsWith(href);return <Link key={href} href={href} onClick={()=>setOpen(false)} className={cn("dashboard-nav-item",active&&"is-active")} aria-current={active?"page":undefined}><Icon/><span>{label}</span></Link>;})}</nav>;
  return <div className="dashboard-shell"><aside className="dashboard-sidebar"><Link href="/dashboard" className="dashboard-brand"><Logo/></Link><p className="dashboard-nav-label">Workspace</p>{navigation}<div className="dashboard-sidebar-note"><Sparkles/><p>Beautiful moments, thoughtfully organized.</p></div><div className="dashboard-account"><span className="dashboard-avatar">{email?.slice(0,1).toUpperCase()||"S"}</span><span className="min-w-0 flex-1 truncate">{email}</span><form action={signOut}><button type="submit" aria-label={labels.signOut}><LogOut/></button></form></div></aside><div className="dashboard-stage"><DashboardAmbientBackground/><header className="dashboard-topbar"><button className="dashboard-menu" onClick={()=>setOpen(true)} aria-label="Open menu"><Menu/></button><Link href="/dashboard" className="dashboard-mobile-brand"><Logo/></Link><div className="ml-auto"><LocaleSwitcher current={locale}/></div></header><main className="dashboard-main">{children}</main></div>{open&&<button className="dashboard-scrim" aria-label="Close menu" onClick={()=>setOpen(false)}/>}<aside className={cn("dashboard-drawer",open&&"is-open")} aria-hidden={!open}><div className="flex items-center justify-between"><Logo/><button className="dashboard-menu" onClick={()=>setOpen(false)} aria-label="Close menu"><X/></button></div><div className="mt-8">{navigation}</div><div className="dashboard-account mt-auto"><span className="dashboard-avatar">{email?.slice(0,1).toUpperCase()||"S"}</span><span className="min-w-0 flex-1 truncate">{email}</span></div></aside></div>;
}
