import { MetricCard } from "@/components/ui/primitives";
import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatIDR, formatDate } from "@/lib/utils";
import { ArrowRight, User, Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

const projectStatuses: Record<string, { label: string; variant: BadgeProps["variant"] }> = {
  DRAFT: { label: "Draft", variant: "outline" },
  OPEN: { label: "Menerima proposal", variant: "default" },
  IN_PROGRESS: { label: "Dalam pengerjaan", variant: "default" },
  COMPLETED: { label: "Selesai", variant: "secondary" },
  CANCELLED: { label: "Dibatalkan", variant: "danger" },
};

export const metadata = {
  title: "Dashboard Klien | Solusiku",
  description: "Pantau project, proposal talent, dan riwayat simulasi pembayaran Anda.",
};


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
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
              Halo, {user.name}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Pantau perkembangan project, review penawaran talenta, dan kelola pembayaran milestone Anda.
            </p>
          </div>

          <Link id="client-create-project" href="/projects/create" className={buttonVariants()}>
            <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
            Buat project baru
          </Link>
        </div>

        <section className="dashboard-editorial" aria-label="Ringkasan aktivitas">
          <div className="dashboard-focus">
            <p className="eyebrow">Aktivitas project</p>
            <h2 className="mt-3">Prioritas bisnis Anda hari ini</h2>
            {activeProjects.slice(0, 3).map((project) => (
              <div key={project.id} className="focus-line">
                <Link href={`/projects/${project.id}`} className="!mt-0 break-words">{project.title}</Link>
                <span className="text-xs text-slate-500">Dalam pengerjaan</span>
              </div>
            ))}
            {!activeProjects.length && <p>Belum ada project aktif. Susun kebutuhan pertama atau tinjau proposal yang masuk.</p>}
            <Link id="client-view-projects" href="#projects">Lihat seluruh project <ArrowRight className="inline h-4 w-4" aria-hidden="true" /></Link>
          </div>
          <div className="dashboard-focus">
            <p className="eyebrow">Perlu perhatian Anda</p>
            <h2 className="mt-3">{pendingProposalsCount} proposal masuk</h2>
            <p>{openProjects.length} project terbuka untuk penawaran. Bandingkan keahlian dan pendekatan sebelum memilih talent.</p>
            <Link id="client-open-assistant" href="/ai-assistant">Susun kebutuhan dengan AI <ArrowRight className="inline h-4 w-4" aria-hidden="true" /></Link>
            <Link id="client-open-messages" href="/messages">Buka percakapan <ArrowRight className="inline h-4 w-4" aria-hidden="true" /></Link>
          </div>
        </section>
        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <MetricCard label="Project aktif" value={activeProjects.length} description="Sedang dalam pengerjaan" />
          <MetricCard label="Proposal masuk" value={pendingProposalsCount} description="Pada project yang masih terbuka" />
          <MetricCard label="Transaksi berhasil" value={formatIDR(totalSpent)} description="Dari 10 transaksi simulasi terakhir" />
          <MetricCard label="Project selesai" value={completedProjects.length} description="Kolaborasi terselesaikan" />
        </div>
        {/* Active Projects Table */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="projects" className="scroll-mt-28 text-xl font-bold text-slate-900">Project UMKM Anda</h2>
            <Link href="/projects/create" className="text-xs text-blue-600 font-semibold hover:underline">
              + Pasang Project
            </Link>
          </div>

          {projects.length === 0 ? (
            <Card className="border border-slate-200/90 bg-white p-8 text-center space-y-3">
              <p className="text-sm text-slate-500 font-medium">Anda belum memiliki project.</p>
              <Link id="client-first-project" href="/projects/create" className={buttonVariants({ size: "sm" })}>
                Buat project pertama Anda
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
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={projectStatuses[proj.status]?.variant ?? "outline"} className="text-xs">
                            {projectStatuses[proj.status]?.label ?? proj.status}
                          </Badge>
                          <Badge variant="outline" className="text-xs">{proj.category}</Badge>
                          <span className="text-xs text-slate-500">{formatDate(proj.createdAt)}</span>
                        </div>

                        <h3 className="font-bold text-slate-900 text-base">
                          <Link href={proj.status === "DRAFT" ? `/projects/create?draftId=${proj.id}` : `/projects/${proj.id}`} className="hover:text-blue-600">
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
                            <span className="text-xs text-slate-400">Siap Ditinjau</span>
                          </div>
                        )}

                        {proj.status === "DRAFT" ? (
                          <Link href={`/projects/create?draftId=${proj.id}`} className={buttonVariants({ size: "sm", variant: "default" })} aria-label={`Lanjutkan draft ${proj.title}`}>
                            Lanjutkan Draft
                          </Link>
                        ) : (
                          <Link href={`/projects/${proj.id}`} className={buttonVariants({ size: "sm", variant: "outline" })} aria-label={`Buka detail ${proj.title}`}>
                            Buka detail
                          </Link>
                        )}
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
          <h2 id="payments" className="scroll-mt-28 text-xl font-semibold text-slate-900">Riwayat simulasi pembayaran</h2>
          <p className="text-sm text-slate-500">Menampilkan maksimal 10 transaksi terakhir. Simulator internal tidak memproses uang sungguhan.</p>

          {transactions.length === 0 ? (
            <Card className="border border-slate-200/90 bg-white p-6 text-center text-xs text-slate-400">
              Belum ada riwayat transaksi.
            </Card>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto" role="region" aria-labelledby="payments" tabIndex={0}>
              <table className="w-full min-w-[720px] text-left text-xs">
                <caption className="sr-only">Sepuluh transaksi simulasi terbaru</caption>
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 uppercase text-xs tracking-wider">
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
                      <td className="p-3.5 text-slate-500">{tx.paymentMethod || "Tidak tersedia"}</td>
                      <td className="p-3.5 font-bold text-slate-900">{formatIDR(tx.amount)}</td>
                      <td className="p-3.5">
                        <Badge
                          variant={tx.status === "SUCCESS" ? "secondary" : "outline"}
                          className="text-xs"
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
