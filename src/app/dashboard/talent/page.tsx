import { MetricCard } from "@/components/ui/primitives";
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
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Badge variant="secondary" className="mb-2">Dashboard Talenta IT</Badge>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
              Selamat datang, {user.name}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Pantau kontrak aktif, serahkan deliverable milestone, dan cek saldo payout Anda.
            </p>
          </div>

          <Link href="/projects">
            <Button className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs h-11 px-5 shadow-sm flex items-center gap-2">
              <Search className="h-4 w-4" />
              <span>Jelajahi Project Terbuka</span>
            </Button>
          </Link>
        </div>

<section className="dashboard-editorial"><div className="dashboard-focus"><p className="eyebrow">YOUR WORK, IN FOCUS</p><h2 className="mt-3">Pekerjaan yang sedang berjalan</h2>{activeContracts.slice(0,3).map(contract=><div key={contract.id} className="focus-line"><Link href={`/projects/${contract.projectId}`} className="!mt-0">{contract.project.title}</Link><span className="text-xs text-slate-500">{contract.milestones.filter(m=>m.status==='APPROVED').length}/{contract.milestones.length} milestone</span></div>)}{!activeContracts.length&&<p>Belum ada pekerjaan aktif. Temukan kebutuhan bisnis yang sesuai dengan keahlian Anda.</p>}<Link href="/projects">Jelajahi peluang project ?</Link></div><div className="dashboard-focus"><p className="eyebrow">PROPOSAL PIPELINE</p><h2 className="mt-3">{proposals.filter(p=>p.status==='PENDING').length} menunggu keputusan</h2><p>Tinjau penawaran, diskusikan kebutuhan, dan siapkan pendekatan teknis yang jelas.</p><Link href="#proposals">Lihat status proposal ?</Link><Link href="/messages">Buka percakapan ?</Link></div></section>
        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5"><MetricCard label="Total Penghasilan" value={formatIDR(profile?.totalEarnings || 0)} description="Pendapatan dari project" /><MetricCard label="Dana Milestone" value={formatIDR(heldInEscrow)} description="Menunggu persetujuan hasil" /><MetricCard label="Kontrak Aktif" value={activeContracts.length} description="Project dalam pengerjaan" /><MetricCard label="Rating & Reputasi" value={profile?.rating.toFixed(1) || "5.0"} description={`${profile?.reviewCount || 0} ulasan klien`} /></div>
        {/* Ongoing Contracts & Milestones */}
        <div className="space-y-4">
          <h2 id="projects" className="scroll-mt-28 text-xl font-bold text-slate-900">Kontrak & Tugas Milestone Aktif</h2>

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
                      <Badge variant="default" className="text-xs mb-1">Kontrak Aktif</Badge>
                      <h3 className="font-bold text-slate-900 text-lg hover:text-blue-600">
                        <Link href={`/projects/${c.projectId}`}>{c.project.title}</Link>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Klien: {c.client.businessProfile?.companyName || c.client.name} ({c.client.city || "Indonesia"})
                      </p>
                    </div>

                    <div className="text-left sm:text-right shrink-0">
                      <span className="text-xs text-slate-400 block uppercase font-semibold">Total Nilai Kontrak</span>
                      <span className="text-lg font-semibold text-slate-900">{formatIDR(c.totalAmount)}</span>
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
                          <div className="flex flex-wrap justify-between items-start gap-2">
                            <span className="font-bold text-slate-800 line-clamp-1">{m.title}</span>
                            <span className="font-mono font-bold text-slate-900">{formatIDR(m.amount)}</span>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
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
                              className="text-xs"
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

        <div id="payments" className="scroll-mt-28 corporate-card p-6"><h2 className="text-xl font-semibold mb-4">Riwayat Pendapatan</h2>{transactions.length === 0 ? <p className="text-sm text-slate-500">Belum ada pembayaran diterima.</p> : <div className="space-y-4">{transactions.map((transaction) => <div key={transaction.id} className="flex justify-between gap-4 border-b border-slate-200 pb-3 text-sm"><span>{transaction.contract?.project.title || "Pembayaran milestone"}</span><strong>{formatIDR(transaction.amount)}</strong></div>)}</div>}</div>
        {/* Proposals Status Table */}
        <div className="space-y-4">
          <h2 id="proposals" className="scroll-mt-28 text-xl font-bold text-slate-900">Riwayat Penawaran / Proposal Anda</h2>

          {proposals.length === 0 ? (
            <Card className="border border-slate-200/90 bg-white p-6 text-center text-xs text-slate-400">
              Belum ada proposal yang diajukan.
            </Card>
          ) : (
            <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 uppercase text-xs tracking-wider">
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
                          className="text-xs"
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
