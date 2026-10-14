"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, ShieldCheck, ArrowRight, MessageSquare, Receipt, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatIDR, formatDateTime } from "@/lib/utils";

function SuccessContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const orderId = searchParams.get("orderId");

  const [paymentData, setPaymentData] = useState<any | null>(null);

  useEffect(() => {
    if (!orderId) return;
    fetch(`/api/payments/${orderId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data?.payment) {
          setPaymentData(data.payment);
        }
      })
      .catch((e) => console.error(e));
  }, [orderId]);

  const transaction = paymentData?.transaction;
  const project = transaction?.contract?.project;
  const talent = transaction?.contract?.talent;

  return (
    <div className="min-h-screen bg-slate-50 py-16 flex items-center justify-center">
      <div className="mx-auto max-w-lg w-full px-4">
        <Card className="border border-slate-200/90 shadow-xl bg-white text-center overflow-hidden">
          <div className="bg-gradient-to-br from-emerald-600 to-teal-700 p-8 text-white">
            <div className="h-16 w-16 mx-auto rounded-full bg-white text-emerald-600 flex items-center justify-center mb-4 shadow-lg animate-bounce">
              <CheckCircle2 className="h-10 w-10" />
            </div>
            <h1 className="text-2xl font-black tracking-tight">Pembayaran Berhasil!</h1>
            <p className="text-xs text-emerald-100 mt-1">
              Dana Anda telah diamankan di rekening escrow Solusiku.
            </p>
          </div>

          <CardContent className="p-6 sm:p-8 space-y-6 text-left">
            <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-800 space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>Dana Berstatus HELD (Aman)</span>
              </div>
              <p className="text-[11px] leading-relaxed text-emerald-700">
                Talenta telah kami beri notifikasi bahwa milestone ini telah didanai penuh. Talenta dapat segera mulai mengerjakan tugas. Dana hanya akan dicairkan setelah Anda menyetujui hasil akhir.
              </p>
            </div>

            {transaction && (
              <div className="space-y-2.5 text-xs border-t border-slate-100 pt-4">
                <div className="flex justify-between text-slate-500">
                  <span>Nomor Invoice:</span>
                  <span className="font-mono font-bold text-slate-900">{transaction.invoiceNumber}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Order ID:</span>
                  <span className="font-mono text-slate-700">{orderId}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Waktu Pembayaran:</span>
                  <span className="text-slate-800">{formatDateTime(paymentData.paidAt || new Date())}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Metode:</span>
                  <span className="font-semibold text-slate-800">{paymentData.paymentMethod || "QRIS"}</span>
                </div>
                <div className="flex justify-between text-slate-500 border-t border-slate-100 pt-2 text-sm">
                  <span className="font-bold text-slate-900">Total Terverifikasi:</span>
                  <span className="font-black text-blue-600">{formatIDR(paymentData.amount)}</span>
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 space-y-2">
              {project && (
                <Link href={`/projects/${project.id}`} className="block w-full">
                  <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs h-11 flex items-center justify-center gap-2">
                    <span>Lihat Perkembangan Project</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              )}

              {talent && project && (
                <Link href={`/messages?recipientId=${talent.id}&projectId=${project.id}`} className="block w-full">
                  <Button variant="outline" className="w-full text-xs font-semibold h-11 flex items-center justify-center gap-2">
                    <MessageSquare className="h-4 w-4" />
                    <span>Hubungi Talenta via Chat</span>
                  </Button>
                </Link>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-xs text-slate-400">Memuat status pembayaran...</div>}>
      <SuccessContent />
    </Suspense>
  );
}
