import { NeuSidebar } from "@/components/neu-sidebar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <div className="neu-workspace"><NeuSidebar /><div className="neu-workspace-content min-w-0">{children}</div></div>;
}
