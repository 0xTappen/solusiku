import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { formatDate, formatDateTime } from "@/lib/utils";
import {
  Bell,
  CheckCircle2,
  AlertCircle,
  FileText,
  DollarSign,
  Star,
  MessageSquare,
  ShieldCheck,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";


export default async function NotificationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  // Mark all as read
  await prisma.notification.updateMany({
    where: { userId: user.id, isRead: false },
    data: { isRead: true },
  });

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "PAYMENT_SUCCESS":
        return (
          <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-700">
            <DollarSign className="h-5 w-5" />
          </div>
        );
      case "PROPOSAL_RECEIVED":
      case "PROPOSAL_ACCEPTED":
        return (
          <div className="p-2.5 rounded-xl bg-blue-100 text-blue-700">
            <FileText className="h-5 w-5" />
          </div>
        );
      case "MILESTONE_APPROVED":
        return (
          <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-5 w-5" />
          </div>
        );
      case "REVISION_REQUESTED":
      case "DISPUTE_OPENED":
        return (
          <div className="p-2.5 rounded-xl bg-rose-100 text-rose-700">
            <AlertCircle className="h-5 w-5" />
          </div>
        );
      case "REVIEW_SUBMITTED":
        return (
          <div className="p-2.5 rounded-xl bg-amber-100 text-amber-700">
            <Star className="h-5 w-5" />
          </div>
        );
      default:
        return (
          <div className="p-2.5 rounded-xl bg-slate-100 text-slate-700">
            <Bell className="h-5 w-5" />
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div>
          <Badge variant="default" className="mb-2">Pemberitahuan</Badge>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            Notifikasi Anda
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Riwayat update project, verifikasi pembayaran milestone, dan penyerahan tugas milestone.
          </p>
        </div>

        {notifications.length === 0 ? (
          <Card className="border border-slate-200 bg-white p-12 text-center space-y-2">
            <Bell className="h-10 w-10 text-slate-300 mx-auto mb-2" />
            <h3 className="font-bold text-slate-800 text-base">Belum Ada Notifikasi</h3>
            <p className="text-xs text-slate-400">
              Pemberitahuan mengenai project atau pesan Anda akan muncul di sini.
            </p>
          </Card>
        ) : (
          <div className="space-y-3">
            {notifications.map((notif) => (
              <Card
                key={notif.id}
                className={`border transition-all hover:border-blue-300 ${
                  !notif.isRead ? "bg-blue-50/30 border-blue-200" : "bg-white border-slate-200/90"
                }`}
              >
                <CardContent className="p-5 flex items-start gap-4">
                  {getNotificationIcon(notif.type)}

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h4 className="font-bold text-slate-900 text-sm break-words">{notif.title}</h4>
                      <span className="text-xs text-slate-400 shrink-0">
                        {formatDateTime(notif.createdAt)}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {notif.message}
                    </p>

                    {notif.link && (
                      <Link
                        href={notif.link}
                        className="inline-flex items-center gap-1 text-xs text-blue-600 font-bold hover:underline mt-2"
                      >
                        <span>Lihat Rincian</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
