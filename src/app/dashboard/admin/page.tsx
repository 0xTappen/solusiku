import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatIDR, formatDate } from "@/lib/utils";
import {
  ShieldAlert,
  Users,
  DollarSign,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  Scale,
  Eye,
  FileCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { AdminDisputeTable } from "@/components/admin-dispute-table";


export default async function AdminDashboardPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    redirect("/");
  }

  // Aggregate stats
  const totalUsers = await prisma.user.count();
  const totalProjects = await prisma.project.count();
  const openDisputes = await prisma.dispute.count({ where: { status: "OPEN" } });

  const allTransactions = await prisma.transaction.findMany({
    where: { status: "SUCCESS" },
  });

  const totalGMV = allTransactions
    .filter((t) => t.type === "PAYMENT_DEPOSIT" || t.type === "ESCROW_HOLD")
    .reduce((sum, t) => sum + t.amount, 0);

  const platformFees = allTransactions.reduce((sum, t) => sum + t.platformFee, 0);

  // Fetch recent users
  const recentUsers = await prisma.user.findMany({
    take: 8,
    orderBy: { createdAt: "desc" },
    include: {
      talentProfile: true,
      businessProfile: true,
    },
  });

  // Fetch disputes
  const disputes = await prisma.dispute.findMany({
    include: {
      contract: {
        include: {
          project: true,
          client: true,
          talent: true,
        },
      },
      initiator: true,
      respondent: true,
    },
    orderBy: { createdAt: "desc" },
  });

  // Fetch recent audit logs
  const auditLogs = await prisma.auditLog.findMany({
    take: 10,
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { name: true, role: true } },
    },
  });

  return (
    <div className="min-h-screen bg-slate-50 py-10 admin-workspace">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Badge variant="dark" className="mb-2">Admin Control Panel</Badge>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
              Pusat Manajemen Solusiku
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Pengawasan platform: moderasi pengguna, transparansi keuangan platform, dan mediasi sengketa.
            </p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border border-slate-200/90 bg-white">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Gross Merchandise Value</span>
                <div className="p-2 rounded-xl bg-blue-100 text-blue-700">
                  <TrendingUp className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-semibold text-slate-900 mt-2">{formatIDR(totalGMV)}</p>
              <span className="text-xs text-slate-400 mt-0.5 block">Total volume transaksi project</span>
            </CardContent>
          </Card>

          <Card className="border border-slate-200/90 bg-white">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Pendapatan Fee Platform</span>
                <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                  <DollarSign className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-semibold text-emerald-600 mt-2">{formatIDR(platformFees)}</p>
              <span className="text-xs text-slate-400 mt-0.5 block">Komisi platform 8% terkumpul</span>
            </CardContent>
          </Card>

          <Card className="border border-slate-200/90 bg-white">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Total Pengguna</span>
                <div className="p-2 rounded-xl bg-indigo-100 text-indigo-700">
                  <Users className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-semibold text-slate-900 mt-2">{totalUsers}</p>
              <span className="text-xs text-slate-400 mt-0.5 block">UMKM dan Talenta IT terdaftar</span>
            </CardContent>
          </Card>

          <Card className="border border-slate-200/90 bg-white">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Sengketa Terbuka</span>
                <div className="p-2 rounded-xl bg-rose-100 text-rose-700">
                  <Scale className="h-4 w-4" />
                </div>
              </div>
              <p className="text-2xl font-semibold text-rose-600 mt-2">{openDisputes}</p>
              <span className="text-xs text-slate-400 mt-0.5 block">Perlu mediasi admin</span>
            </CardContent>
          </Card>
        </div>

        {/* Dispute Resolution Desk */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Scale className="h-5 w-5 text-rose-600" />
              <span>Meja Mediasi Dispute & Sengketa</span>
            </h2>
          </div>

          <AdminDisputeTable disputes={disputes} />
        </div>

        {/* Users Management Table */}
        <div className="space-y-4">
          <h2 id="users" className="scroll-mt-28 text-xl font-bold text-slate-900">Manajemen Pengguna</h2>
          <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 uppercase text-xs tracking-wider">
                <tr>
                  <th className="p-3.5 pl-5">Nama & Email</th>
                  <th className="p-3.5">Peran</th>
                  <th className="p-3.5">Kota</th>
                  <th className="p-3.5">Profil Spesifik</th>
                  <th className="p-3.5">Status Verifikasi</th>
                  <th className="p-3.5 pr-5">Terdaftar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/60">
                    <td className="p-3.5 pl-5">
                      <span className="font-bold text-slate-900 block">{u.name}</span>
                      <span className="text-xs text-slate-400">{u.email}</span>
                    </td>
                    <td className="p-3.5">
                      <Badge
                        variant={u.role === "CLIENT" ? "default" : u.role === "TALENT" ? "secondary" : "dark"}
                        className="text-xs"
                      >
                        {u.role}
                      </Badge>
                    </td>
                    <td className="p-3.5 text-slate-600">{u.city || "-"}</td>
                    <td className="p-3.5 text-slate-600">
                      {u.businessProfile?.companyName || u.talentProfile?.title || "-"}
                    </td>
                    <td className="p-3.5">
                      {u.isVerified ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 font-bold">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Terverifikasi
                        </span>
                      ) : (
                        <span className="text-slate-400">Belum Verifikasi</span>
                      )}
                    </td>
                    <td className="p-3.5 pr-5 text-slate-400">{formatDate(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Security & Transaction Audit Logs */}
        <div className="space-y-4">
          <h2 id="payments" className="scroll-mt-28 text-xl font-bold text-slate-900">Audit Log Transaksi & Keamanan</h2>
          <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 uppercase text-xs tracking-wider">
                <tr>
                  <th className="p-3.5 pl-5">Aksi / Event</th>
                  <th className="p-3.5">User</th>
                  <th className="p-3.5">Entitas</th>
                  <th className="p-3.5">Detail</th>
                  <th className="p-3.5 pr-5">Waktu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono text-xs">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/60">
                    <td className="p-3.5 pl-5 font-bold text-blue-700">{log.action}</td>
                    <td className="p-3.5 text-slate-700">{log.user?.name || "System"}</td>
                    <td className="p-3.5 text-slate-500">{log.entityType} ({log.entityId.slice(0, 8)}...)</td>
                    <td className="p-3.5 text-slate-600 max-w-xs truncate">{log.details || "-"}</td>
                    <td className="p-3.5 pr-5 text-slate-400">{formatDate(log.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
