"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
export function DashboardBreadcrumbs() {const path=usePathname();const role=path.endsWith('talent')?'Talent':path.includes('/admin')?'Administrasi':'UMKM';return <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-slate-500"><Link href="/">Solusiku</Link><ChevronRight aria-hidden="true" className="h-3 w-3" /><span>Dashboard</span><ChevronRight aria-hidden="true" className="h-3 w-3" /><span aria-current="page">{role}</span></nav>;}
