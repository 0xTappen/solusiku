"use client";
import { useState, type ReactNode } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Sidebar } from "./corporate-sidebar";
import { DashboardBreadcrumbs } from "./dashboard-breadcrumbs";
export function DashboardShell({children}:{children:ReactNode}){const [collapsed,setCollapsed]=useState(false);return <div className="corporate-workspace" data-collapsed={collapsed}><div className="sidebar-column"><Sidebar /></div><div className="corporate-workspace-content min-w-0"><div className="flex items-center gap-4 mb-6"><button className="sidebar-collapse p-2" aria-label={collapsed?"Buka navigasi":"Tutup navigasi"} aria-expanded={!collapsed} onClick={()=>setCollapsed(!collapsed)}>{collapsed?<PanelLeftOpen className="h-4 w-4" />:<PanelLeftClose className="h-4 w-4" />}</button><DashboardBreadcrumbs /></div>{children}</div></div>}
