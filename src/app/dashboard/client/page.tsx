import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatIDR, formatDate } from "@/lib/utils";
import {
  Briefcase,
  Clock,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  FileText,
  User,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";


export default async function ClientDashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role !== "CLIENT" && user.role !== "ADMIN") {
    redirect("/dashboard/talent");
  }

  // Fetch client projects
  const projects = await prisma.project.findMany({
    where: { clientId: user.id },
    include: {
      selectedTalent: {
        select: { id: true, name: true, avatarUrl: true, talentProfile: true },
      },
      contracts: {
        include: {
          milestones: true,
        },
      },
      _count: {
        select: { proposals: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // Fetch transactions for client
  const transactions = await prisma.transaction.findMany({
    where: { userId: user.id },
    include: {
      contract: {
        include: { project: true },
      },
      milestone: true,
    },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  const activeProjects = projects.filter((p) => p.status === "IN_PROGRESS");
  const openProjects = projects.filter((p) => p.status === "OPEN");
  const completedProjects = projects.filter((p) => p.status === "COMPLETED");

  const totalSpent = transactions
    .filter((t) => t.status === "SUCCESS")
    .reduce((sum, t) => sum + t.amount, 0);

  const pendingProposalsCount = openProjects.reduce(
    (sum, p) => sum + p._count.proposals,
    0
  );

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Badge variant="default" className="mb-2">Dashboard Klien UMKM</Badge>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">
              Halo, {user.name} 👋
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Pantau perkembangan project, review penawaran talenta, dan kelola pembayaran escrow Anda.
            </p>
          </div>

          <Link href="/projects/create">
            <Button className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs h-11 px-5 shadow-sm shadow-blue-500/20 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-300" />
              <span>Buat Project Baru + AI</span>
            </Button>
          </Link>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border border-slate-200/90 bg-white">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Project Aktif</span>
                <div className="p-2 rounded-xl bg-blue-100 text-blue-700">
                  <Briefcase className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-slate-900 mt-2">{activeProjects.length}</p>
              <span className="text-[11px] text-slate-400 mt-0.5 block">Sedang dalam pengerjaan</span>
            </CardContent>
          </Card>

          <Card className="border border-slate-200/90 bg-white">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Proposal Menunggu</span>
                <div className="p-2 rounded-xl bg-indigo-100 text-indigo-700">
                  <FileText className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-slate-900 mt-2">{pendingProposalsCount}</p>
              <span className="text-[11px] text-indigo-600 font-semibold mt-0.5 block">Perlu direview</span>
            </CardContent>
          </Card>

          <Card className="border border-slate-200/90 bg-white">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Total Transaksi</span>
                <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                  <DollarSign className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-emerald-600 mt-2">{formatIDR(totalSpent)}</p>
              <span className="text-[11px] text-slate-400 mt-0.5 block">Terlindungi rekber escrow</span>
            </CardContent>
          </Card>

          <Card className="border border-slate-200/90 bg-white">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Project Selesai</span>
                <div className="p-2 rounded-xl bg-amber-100 text-amber-700">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-slate-900 mt-2">{completedProjects.length}</p>
              <span className="text-[11px] text-slate-400 mt-0.5 block">Sukses terimplementasi</span>
            </CardContent>
          </Card>
        </div>

        {/* Active Projects Table */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">Project UMKM Anda</h2>
            <Link href="/projects/create" className="text-xs text-blue-600 font-semibold hover:underline">
              + Pasang Project
            </Link>
          </div>

          {projects.length === 0 ? (
            <Card className="border border-slate-200/90 bg-white p-8 text-center space-y-3">
              <p className="text-sm text-slate-500 font-medium">Anda belum memiliki project.</p>
              <Link href="/projects/create">
                <Button size="sm" className="bg-blue-600 text-white text-xs">
                  Buat Project Pertama Anda
                </Button>
              </Link>
            </Card>
          ) : (
            <div className="space-y-3">
              {projects.map((proj) => {
                const contract = proj.contracts[0];
                const milestones = contract?.milestones || [];
                const approvedMilestones = milestones.filter((m) => m.status === "APPROVED").length;

                return (
                  <Card key={proj.id} className="border border-slate-200/90 bg-white p-5 hover:border-blue-300 transition-all">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={proj.status === "OPEN" ? "secondary" : proj.status === "IN_PROGRESS" ? "default" : "accent"}
                            className="text-[10px]"
                          >
                            {proj.status === "OPEN" ? "Menerima Bidding" : proj.status === "IN_PROGRESS" ? "Sedang Dikerjakan" : "Selesai"}
                          </Badge>
                          <Badge variant="outline" className="text-[10px]">{proj.category}</Badge>
                          <span className="text-[11px] text-slate-400">{formatDate(proj.createdAt)}</span>
                        </div>

                        <h3 className="font-bold text-slate-900 text-base">
                          <Link href={`/projects/${proj.id}`} className="hover:text-blue-600">
                            {proj.title}
                          </Link>
                        </h3>

                        {proj.selectedTalent && (
                          <p className="text-xs text-slate-600 flex items-center gap-1.5">
                            <User className="h-3.5 w-3.5 text-slate-400" />
                            <span>Talenta Ditugaskan: <strong>{proj.selectedTalent.name}</strong> ({proj.selectedTalent.talentProfile?.title})</span>
                          </p>
                        )}

                        {milestones.length > 0 && (
                          <p className="text-xs text-slate-500 font-medium">
                            Milestone: {approvedMilestones} dari {milestones.length} disetujui
                          </p>
                        )}
                      </div>

                      <div className="shrink-0 flex items-center gap-3">
                        {proj.status === "OPEN" && (
                          <div className="text-right">
                            <span className="text-xs font-bold text-blue-600 block">{proj._count.proposals} Proposal</span>
                            <span className="text-[11px] text-slate-400">Siap Ditinjau</span>
                          </div>
                        )}

                        <Link href={`/projects/${proj.id}`}>
                          <Button size="sm" variant="outline" className="text-xs font-semibold">
                            Buka Detail
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Transaction & Escrow History Table */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Riwayat Pembayaran & Escrow</h2>

          {transactions.length === 0 ? (
            <Card className="border border-slate-200/90 bg-white p-6 text-center text-xs text-slate-400">
              Belum ada riwayat transaksi.
            </Card>
          ) : (
            <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-3.5 pl-5">Nomor Invoice</th>
                    <th className="p-3.5">Project / Milestone</th>
                    <th className="p-3.5">Metode</th>
                    <th className="p-3.5">Nominal</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 pr-5">Tanggal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/60">
                      <td className="p-3.5 pl-5 font-mono font-bold text-slate-900">{tx.invoiceNumber}</td>
                      <td className="p-3.5 text-slate-700">
                        {tx.milestone?.title || tx.contract?.project?.title || tx.notes || "Deposit"}
                      </td>
                      <td className="p-3.5 text-slate-500">{tx.paymentMethod || "QRIS/VA"}</td>
                      <td className="p-3.5 font-bold text-slate-900">{formatIDR(tx.amount)}</td>
                      <td className="p-3.5">
                        <Badge
                          variant={tx.status === "SUCCESS" ? "secondary" : "outline"}
                          className="text-[10px]"
                        >
                          {tx.status}
                        </Badge>
                      </td>
                      <td className="p-3.5 pr-5 text-slate-400">{formatDate(tx.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
