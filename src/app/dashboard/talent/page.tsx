import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatIDR, formatDate } from "@/lib/utils";
import {
  Briefcase,
  DollarSign,
  Star,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldCheck,
  Send,
  User,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";


export default async function TalentDashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role !== "TALENT" && user.role !== "ADMIN") {
    redirect("/dashboard/client");
  }

  const profile = user.talentProfile;

  // Fetch active contracts for talent
  const contracts = await prisma.contract.findMany({
    where: { talentId: user.id },
    include: {
      project: true,
      client: {
        select: { name: true, city: true, businessProfile: true },
      },
      milestones: {
        orderBy: { order: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // Fetch proposals submitted by talent
  const proposals = await prisma.proposal.findMany({
    where: { talentId: user.id },
    include: {
      project: {
        include: {
          client: { select: { name: true, city: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // Fetch payout transactions
  const transactions = await prisma.transaction.findMany({
    where: {
      userId: user.id,
      type: "PAYOUT",
    },
    include: {
      milestone: true,
      contract: { include: { project: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const activeContracts = contracts.filter((c) => c.status === "ACTIVE");

  // Calculate funds currently held in escrow (funded milestones in active contracts)
  let heldInEscrow = 0;
  for (const c of activeContracts) {
    for (const m of c.milestones) {
      if (m.status === "FUNDED" || m.status === "SUBMITTED" || m.status === "REVISION_REQUESTED") {
        heldInEscrow += m.amount * 0.92; // 92% net to talent
      }
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Badge variant="secondary" className="mb-2">Dashboard Talenta IT</Badge>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">
              Halo, {user.name} 💻
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Pantau kontrak aktif, serahkan deliverable milestone, dan cek saldo payout Anda.
            </p>
          </div>

          <Link href="/projects">
            <Button className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs h-11 px-5 shadow-sm shadow-blue-500/20 flex items-center gap-2">
              <Search className="h-4 w-4" />
              <span>Jelajahi Project Terbuka</span>
            </Button>
          </Link>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border border-slate-200/90 bg-white">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Total Penghasilan Cair</span>
                <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                  <DollarSign className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-emerald-600 mt-2">
                {formatIDR(profile?.totalEarnings || 0)}
              </p>
              <span className="text-[11px] text-slate-400 mt-0.5 block">Siap ditransfer ke rekening</span>
            </CardContent>
          </Card>

          <Card className="border border-slate-200/90 bg-white">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Dana Diamankan di Escrow</span>
                <div className="p-2 rounded-xl bg-blue-100 text-blue-700">
                  <ShieldCheck className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-blue-600 mt-2">{formatIDR(heldInEscrow)}</p>
              <span className="text-[11px] text-slate-400 mt-0.5 block">Akan cair setelah milestone approved</span>
            </CardContent>
          </Card>

          <Card className="border border-slate-200/90 bg-white">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Kontrak Sedang Berjalan</span>
                <div className="p-2 rounded-xl bg-indigo-100 text-indigo-700">
                  <Briefcase className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-slate-900 mt-2">{activeContracts.length}</p>
              <span className="text-[11px] text-slate-400 mt-0.5 block">Project dalam pengerjaan</span>
            </CardContent>
          </Card>

          <Card className="border border-slate-200/90 bg-white">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Rating & Reputasi</span>
                <div className="p-2 rounded-xl bg-amber-100 text-amber-700">
                  <Star className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-slate-900 mt-2 flex items-center gap-1.5">
                <span>{profile?.rating.toFixed(1) || "5.0"}</span>
                <span className="text-xs text-slate-400 font-normal">/ 5.0</span>
              </p>
              <span className="text-[11px] text-slate-400 mt-0.5 block">
                {profile?.reviewCount || 0} Ulasan Klien
              </span>
            </CardContent>
          </Card>
        </div>

        {/* Ongoing Contracts & Milestones */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Kontrak & Tugas Milestone Aktif</h2>

          {activeContracts.length === 0 ? (
            <Card className="border border-slate-200/90 bg-white p-8 text-center space-y-3">
              <p className="text-sm text-slate-500 font-medium">Anda belum memiliki kontrak yang sedang berjalan.</p>
              <Link href="/projects">
                <Button size="sm" className="bg-blue-600 text-white text-xs">
                  Cari Project & Ajukan Bidding
                </Button>
              </Link>
            </Card>
          ) : (
            <div className="space-y-4">
              {activeContracts.map((c) => (
                <Card key={c.id} className="border border-slate-200/90 bg-white p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                    <div>
                      <Badge variant="default" className="text-[10px] mb-1">Kontrak Aktif</Badge>
                      <h3 className="font-bold text-slate-900 text-lg hover:text-blue-600">
                        <Link href={`/projects/${c.projectId}`}>{c.project.title}</Link>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Klien: {c.client.businessProfile?.companyName || c.client.name} ({c.client.city || "Indonesia"})
                      </p>
                    </div>

                    <div className="text-left sm:text-right shrink-0">
                      <span className="text-[10px] text-slate-400 block uppercase font-semibold">Total Nilai Kontrak</span>
                      <span className="text-lg font-black text-slate-900">{formatIDR(c.totalAmount)}</span>
                      <span className="text-xs text-emerald-600 font-bold block">
                        Net Payout: {formatIDR(c.talentEarnings)}
                      </span>
                    </div>
                  </div>

                  {/* Milestones in this contract */}
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-slate-700 block">Daftar Milestone:</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {c.milestones.map((m) => (
                        <div
                          key={m.id}
                          className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-1.5"
                        >
                          <div className="flex justify-between items-start">
                            <span className="font-bold text-slate-800 line-clamp-1">{m.title}</span>
                            <span className="font-mono font-bold text-slate-900">{formatIDR(m.amount)}</span>
                          </div>
                          <div className="flex items-center justify-between pt-1">
                            <Badge
                              variant={
                                m.status === "APPROVED"
                                  ? "accent"
                                  : m.status === "SUBMITTED"
                                  ? "default"
                                  : m.status === "FUNDED"
                                  ? "secondary"
                                  : "outline"
                              }
                              className="text-[9px]"
                            >
                              {m.status}
                            </Badge>

                            <Link href={`/projects/${c.projectId}`} className="text-blue-600 font-semibold hover:underline">
                              Detail & Submit →
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Proposals Status Table */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Riwayat Penawaran / Proposal Anda</h2>

          {proposals.length === 0 ? (
            <Card className="border border-slate-200/90 bg-white p-6 text-center text-xs text-slate-400">
              Belum ada proposal yang diajukan.
            </Card>
          ) : (
            <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-3.5 pl-5">Project</th>
                    <th className="p-3.5">Klien UMKM</th>
                    <th className="p-3.5">Penawaran Anda</th>
                    <th className="p-3.5">Durasi</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 pr-5">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {proposals.map((prop) => (
                    <tr key={prop.id} className="hover:bg-slate-50/60">
                      <td className="p-3.5 pl-5 font-bold text-slate-900 max-w-xs truncate">
                        {prop.project.title}
                      </td>
                      <td className="p-3.5 text-slate-600">{prop.project.client.name}</td>
                      <td className="p-3.5 font-bold text-slate-900">{formatIDR(prop.proposedBudget)}</td>
                      <td className="p-3.5 text-slate-500">{prop.proposedDuration}</td>
                      <td className="p-3.5">
                        <Badge
                          variant={
                            prop.status === "ACCEPTED"
                              ? "secondary"
                              : prop.status === "PENDING"
                              ? "default"
                              : "danger"
                          }
                          className="text-[10px]"
                        >
                          {prop.status}
                        </Badge>
                      </td>
                      <td className="p-3.5 pr-5">
                        <Link href={`/projects/${prop.projectId}`} className="text-blue-600 font-semibold hover:underline">
                          Lihat Project
                        </Link>
                      </td>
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
