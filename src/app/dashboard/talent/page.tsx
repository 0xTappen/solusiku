import { MetricCard } from "@/components/ui/primitives";
import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatIDR, formatDate } from "@/lib/utils";
import {
  Briefcase,
  DollarSign,
  Clock,
  ArrowRight,
  ShieldCheck,
  Building,
  CheckCircle2,
  AlertCircle,
  Search,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = {
  title: "Dashboard Talent | Solusiku",
};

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

  // Calculate funds currently pending in active milestones (funded milestones in active contracts)
  let heldInEscrow = 0;
  for (const c of activeContracts) {
    for (const m of c.milestones) {
      if (m.status === "FUNDED" || m.status === "SUBMITTED" || m.status === "REVISION_REQUESTED") {
        heldInEscrow += m.amount * 0.92; // 92% net to talent
      }
    }
  }

  return (
    <div className="min-h-screen bg-slate-50/70 py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <Badge variant="outline" className="mb-2 font-mono text-[11px] uppercase tracking-wider text-slate-600 bg-white">
              Talent Workspace
            </Badge>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
              Selamat datang, {user.name}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Pantau kemajuan kontrak berjalan, deliverable milestone, dan kelola penawaran project.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/projects">
              <Button className="bg-slate-900 hover:bg-slate-800 text-white font-medium text-sm h-10 px-4 flex items-center gap-2">
                <Search className="h-4 w-4" />
                <span>Cari Project Terbuka</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Editorial Overview Section */}
        <section className="dashboard-editorial">
          <div className="dashboard-focus">
            <p className="eyebrow">YOUR WORK, IN FOCUS</p>
            <h2 className="mt-2 text-lg font-semibold text-slate-900">Pekerjaan Sedang Berjalan</h2>
            {activeContracts.length > 0 ? (
              <div className="space-y-2 mt-3">
                {activeContracts.slice(0, 3).map((contract) => (
                  <div key={contract.id} className="focus-line">
                    <Link href={`/projects/${contract.projectId}`} className="font-medium text-slate-900 hover:text-blue-700">
                      {contract.project.title}
                    </Link>
                    <span className="text-xs text-slate-500 font-mono">
                      {contract.milestones.filter((m) => m.status === "APPROVED").length}/{contract.milestones.length} milestone disetujui
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-600 mt-2">
                Belum ada kontrak yang aktif saat ini. Telusuri kebutuhan bisnis UMKM dan ajukan penawaran.
              </p>
            )}
            <div className="mt-4 pt-3 border-t border-slate-100">
              <Link href="/projects" className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline">
                Jelajahi peluang project baru <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="dashboard-focus">
            <p className="eyebrow">PROPOSAL PIPELINE</p>
            <h2 className="mt-2 text-lg font-semibold text-slate-900">
              {proposals.filter((p) => p.status === "PENDING").length} Menunggu Keputusan
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Pantau status proposal Anda, verifikasi kebutuhan teknis klien, dan sesuaikan rincian pendekatan Anda.
            </p>
            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-4">
              <Link href="#proposals" className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline">
                Lihat status proposal <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link href="/messages" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:underline">
                Buka percakapan klien <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <MetricCard
            label="Total Penghasilan"
            value={formatIDR(profile?.totalEarnings || 0)}
            description="Total pendapatan terbayar"
          />
          <MetricCard
            label="Dana Escrow Milestone"
            value={formatIDR(heldInEscrow)}
            description="Tersimpan aman di rekening bersama"
          />
          <MetricCard
            label="Kontrak Aktif"
            value={String(activeContracts.length)}
            description="Project dalam pengerjaan"
          />
          <MetricCard
            label="Rating Klien"
            value={profile?.rating ? `${profile.rating.toFixed(1)} / 5.0` : "5.0 / 5.0"}
            description={`${profile?.reviewCount || 0} review terverifikasi`}
          />
        </div>

        {/* Ongoing Contracts & Milestones (#projects) */}
        <div className="space-y-4 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2">
            <div>
              <h2 id="projects" className="scroll-mt-28 text-xl font-semibold tracking-tight text-slate-900">
                Kontrak & Tugas Milestone Aktif
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Rincian project yang sedang Anda kerjakan, status escrow, dan penyerahan tugas per milestone.
              </p>
            </div>
            <span className="text-xs text-slate-500 font-mono">
              {activeContracts.length} kontrak berjalan
            </span>
          </div>

          {activeContracts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                <Briefcase className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900">Belum Ada Kontrak Berjalan</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Anda belum memiliki kontrak aktif. Ajukan penawaran pada lowongan project UMKM yang sesuai dengan keahlian Anda.
              </p>
              <div className="pt-2">
                <Link href="/projects">
                  <Button size="sm" className="bg-slate-900 hover:bg-slate-800 text-white text-xs">
                    Jelajahi Project & Ajukan Bidding
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {activeContracts.map((c) => {
                const totalM = c.milestones.length;
                const approvedM = c.milestones.filter((m) => m.status === "APPROVED").length;
                const progressPct = totalM > 0 ? Math.round((approvedM / totalM) * 100) : 0;
                const clientName = c.client.businessProfile?.companyName || c.client.name;
                const clientLocation = c.client.city || "Indonesia";

                return (
                  <div
                    key={c.id}
                    className="rounded-xl border border-slate-200 bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-6"
                  >
                    {/* Contract Header */}
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-5 border-b border-slate-100">
                      <div className="space-y-2 max-w-2xl">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Kontrak Berjalan
                          </span>
                          <span className="text-xs text-slate-500 flex items-center gap-1">
                            <Building className="h-3.5 w-3.5 text-slate-400" />
                            {clientName} · {clientLocation}
                          </span>
                          <span className="text-xs text-slate-400 font-mono">
                            Mulai: {formatDate(c.createdAt)}
                          </span>
                        </div>

                        <h3 className="text-lg font-semibold text-slate-900 hover:text-blue-700 transition-colors">
                          <Link href={`/projects/${c.projectId}`} className="inline-flex items-center gap-1.5">
                            {c.project.title}
                            <ExternalLink className="h-4 w-4 text-slate-400" />
                          </Link>
                        </h3>

                        {/* Progress Bar */}
                        <div className="space-y-1.5 pt-1">
                          <div className="flex justify-between items-center text-xs text-slate-600">
                            <span>Kemajuan Milestone ({approvedM}/{totalM} Selesai)</span>
                            <span className="font-mono font-semibold text-slate-800">{progressPct}%</span>
                          </div>
                          <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Financial info */}
                      <div className="lg:text-right shrink-0 p-3.5 rounded-lg bg-slate-50 border border-slate-100 space-y-1">
                        <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 block">
                          Total Nilai Kontrak
                        </span>
                        <div className="text-base font-semibold text-slate-900 font-mono">
                          {formatIDR(c.totalAmount)}
                        </div>
                        <div className="text-xs text-emerald-700 font-medium">
                          Payout Bersih: <span className="font-mono font-semibold">{formatIDR(c.talentEarnings)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Milestones list */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                          Tahapan & Deliverable Milestone
                        </span>
                        <span className="text-xs text-slate-500">
                          Total {totalM} milestone
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {c.milestones.map((m, idx) => {
                          const isApproved = m.status === "APPROVED";
                          const isSubmitted = m.status === "SUBMITTED";
                          const isFunded = m.status === "FUNDED";
                          const isRevision = m.status === "REVISION_REQUESTED";

                          return (
                            <div
                              key={m.id}
                              className={`p-4 rounded-lg border text-xs flex flex-col justify-between gap-3 ${
                                isApproved
                                  ? "bg-slate-50/70 border-slate-200"
                                  : isSubmitted
                                  ? "bg-blue-50/40 border-blue-200"
                                  : isRevision
                                  ? "bg-amber-50/50 border-amber-200"
                                  : "bg-white border-slate-200"
                              }`}
                            >
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-mono text-[11px] text-slate-500 font-semibold">
                                    Milestone {m.order || idx + 1}
                                  </span>
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider ${
                                    isApproved
                                      ? "bg-emerald-100 text-emerald-800"
                                      : isSubmitted
                                      ? "bg-blue-100 text-blue-800"
                                      : isRevision
                                      ? "bg-amber-100 text-amber-800"
                                      : isFunded
                                      ? "bg-indigo-100 text-indigo-800"
                                      : "bg-slate-100 text-slate-700"
                                  }`}>
                                    {m.status.replace("_", " ")}
                                  </span>
                                </div>

                                <h4 className="font-semibold text-slate-900 text-sm line-clamp-1">
                                  {m.title}
                                </h4>
                                {m.description && (
                                  <p className="text-slate-600 text-[11px] line-clamp-2 leading-relaxed">
                                    {m.description}
                                  </p>
                                )}
                              </div>

                              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                                <span className="font-mono font-semibold text-slate-900">
                                  {formatIDR(m.amount)}
                                </span>

                                <Link
                                  href={`/projects/${c.projectId}`}
                                  className="text-blue-700 hover:text-blue-800 font-semibold text-[11px] inline-flex items-center gap-1"
                                >
                                  {isSubmitted ? "Cek Review" : isApproved ? "Selesai" : "Kirim Deliverable"}
                                  <ArrowRight className="h-3 w-3" />
                                </Link>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Riwayat Pembayaran / Escrow Payouts */}
        <div id="payments" className="scroll-mt-28 rounded-xl border border-slate-200 bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Riwayat Payout Escrow</h2>
              <p className="text-xs text-slate-500 mt-0.5">Daftar pencairan dana milestone yang telah disetujui klien ke saldo rekening Anda.</p>
            </div>
            <span className="text-xs font-mono text-slate-500">{transactions.length} transaksi</span>
          </div>

          {transactions.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">
              Belum ada riwayat payout milestone yang selesai.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-[11px] uppercase tracking-wider font-semibold">
                    <th className="py-2.5 pr-4">Tanggal</th>
                    <th className="py-2.5 px-4">Project & Milestone</th>
                    <th className="py-2.5 px-4">Tipe Transaksi</th>
                    <th className="py-2.5 pl-4 text-right">Jumlah Bersih</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/50">
                      <td className="py-3 pr-4 font-mono text-slate-500">
                        {formatDate(tx.createdAt)}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {tx.contract?.project.title || "Pembayaran milestone"}
                        {tx.milestone && (
                          <span className="block text-[11px] text-slate-500 font-normal">
                            Milestone: {tx.milestone.title}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {tx.type}
                        </span>
                      </td>
                      <td className="py-3 pl-4 text-right font-mono font-semibold text-emerald-700">
                        +{formatIDR(tx.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Proposals Pipeline Table */}
        <div id="proposals" className="scroll-mt-28 rounded-xl border border-slate-200 bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Riwayat Penawaran / Bidding Anda</h2>
              <p className="text-xs text-slate-500 mt-0.5">Daftar proposal yang Anda ajukan untuk project UMKM.</p>
            </div>
            <span className="text-xs font-mono text-slate-500">{proposals.length} proposal diajukan</span>
          </div>

          {proposals.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-500 space-y-2">
              <p>Belum ada proposal yang Anda ajukan.</p>
              <Link href="/projects" className="text-blue-700 font-semibold hover:underline inline-block">
                Cari lowongan project sekarang &rarr;
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-[11px] uppercase tracking-wider font-semibold">
                    <th className="py-2.5 pr-4">Project</th>
                    <th className="py-2.5 px-4">Klien UMKM</th>
                    <th className="py-2.5 px-4">Penawaran Biaya</th>
                    <th className="py-2.5 px-4">Estimasi Durasi</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 pl-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {proposals.map((prop) => (
                    <tr key={prop.id} className="hover:bg-slate-50/50">
                      <td className="py-3 pr-4 font-semibold text-slate-900 max-w-xs truncate">
                        <Link href={`/projects/${prop.projectId}`} className="hover:text-blue-700">
                          {prop.project.title}
                        </Link>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {prop.project.client.name}
                        {prop.project.client.city && ` (${prop.project.client.city})`}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                        {formatIDR(prop.proposedBudget)}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {prop.proposedDuration}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider ${
                          prop.status === "ACCEPTED"
                            ? "bg-emerald-100 text-emerald-800"
                            : prop.status === "PENDING"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-rose-100 text-rose-800"
                        }`}>
                          {prop.status}
                        </span>
                      </td>
                      <td className="py-3 pl-4 text-right">
                        <Link
                          href={`/projects/${prop.projectId}`}
                          className="text-blue-700 hover:text-blue-800 font-semibold inline-flex items-center gap-1"
                        >
                          Lihat
                          <ArrowRight className="h-3 w-3" />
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
