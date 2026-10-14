"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  ShieldCheck,
  CheckCircle2,
  Lock,
  QrCode,
  Building,
  CreditCard,
  Loader2,
  AlertCircle,
  ArrowRight,
  Receipt,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatIDR } from "@/lib/utils";

function SimulatorContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const orderId = searchParams.get("orderId");

  const [paymentData, setPaymentData] = useState<any | null>(null);
  const [selectedMethod, setSelectedMethod] = useState("QRIS");
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!orderId) {
      setError("Order ID tidak ditemukan di URL");
      setLoading(false);
      return;
    }

    // Fetch payment and milestone details
    fetch(`/api/payments/${orderId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data?.payment) {
          setPaymentData(data.payment);
        } else {
          setError(data.error || "Data tagihan tidak ditemukan");
        }
      })
      .catch((err) => setError(err.message || "Gagal memuat tagihan"))
      .finally(() => setLoading(false));
  }, [orderId]);

  const handleSimulatePayment = async () => {
    if (!orderId) return;
    setProcessing(true);
    setError("");

    try {
      const res = await fetch("/api/webhooks/payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          action: "SIMULATE_PAYMENT_SUCCESS",
          paymentMethod: selectedMethod,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memproses pembayaran");
      }

      router.push(`/checkout/success?orderId=${orderId}`);
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan pembayaran");
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <p className="text-sm text-slate-500 font-medium">Menghubungkan ke Hosted Payment Gateway...</p>
      </div>
    );
  }

  if (error || !paymentData) {
    return (
      <div className="mx-auto max-w-md my-16 p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-4">
        <AlertCircle className="h-12 w-12 text-rose-500 mx-auto" />
        <h3 className="text-lg font-bold text-slate-900">Pembayaran Tidak Ditemukan</h3>
        <p className="text-xs text-slate-500">{error || "Data order tidak valid"}</p>
        <Button onClick={() => router.push("/projects")} variant="outline" className="text-xs">
          Kembali ke Daftar Project
        </Button>
      </div>
    );
  }

  const transaction = paymentData.transaction;
  const milestone = transaction?.milestone;
  const contract = transaction?.contract;

  return (
    <div className="min-h-screen bg-slate-100/70 py-12">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        {/* Gateway Header */}
        <div className="flex items-center justify-between pb-6 mb-6 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white font-black text-lg">
              S
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-slate-900 text-base">Solusiku Payment Gateway</span>
                <Badge variant="outline" className="text-[10px] bg-white border-blue-200 text-blue-700">
                  Midtrans / Xendit Sandbox
                </Badge>
              </div>
              <p className="text-[11px] text-slate-500 flex items-center gap-1">
                <Lock className="h-3 w-3 text-emerald-600" /> Transaksi Terenkripsi 256-bit SSL & Escrow Protection
              </p>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] text-slate-400 block font-mono">Invoice #{transaction.invoiceNumber}</span>
            <span className="text-xs font-bold text-slate-700 font-mono">Order: {orderId}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Left Column: Payment Method Selection */}
          <div className="md:col-span-7 space-y-4">
            <Card className="border border-slate-200 bg-white">
              <CardContent className="p-6 space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Pilih Metode Pembayaran
                </h4>

                <div className="space-y-2">
                  {/* QRIS */}
                  <label
                    onClick={() => setSelectedMethod("QRIS")}
                    className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-all ${
                      selectedMethod === "QRIS"
                        ? "border-blue-600 bg-blue-50/50 ring-1 ring-blue-600"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-blue-100 text-blue-700">
                        <QrCode className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900">QRIS Instan</p>
                        <p className="text-[11px] text-slate-500">BCA, GoPay, OVO, Dana, ShopeePay</p>
                      </div>
                    </div>
                    <span className="h-4 w-4 rounded-full border border-slate-300 flex items-center justify-center">
                      {selectedMethod === "QRIS" && <span className="h-2 w-2 rounded-full bg-blue-600" />}
                    </span>
                  </label>

                  {/* Virtual Account */}
                  <label
                    onClick={() => setSelectedMethod("VIRTUAL_ACCOUNT")}
                    className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-all ${
                      selectedMethod === "VIRTUAL_ACCOUNT"
                        ? "border-blue-600 bg-blue-50/50 ring-1 ring-blue-600"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-emerald-100 text-emerald-700">
                        <Building className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900">Virtual Account Bank</p>
                        <p className="text-[11px] text-slate-500">BCA, Mandiri, BNI, BRI (Otomatis)</p>
                      </div>
                    </div>
                    <span className="h-4 w-4 rounded-full border border-slate-300 flex items-center justify-center">
                      {selectedMethod === "VIRTUAL_ACCOUNT" && <span className="h-2 w-2 rounded-full bg-blue-600" />}
                    </span>
                  </label>

                  {/* Card */}
                  <label
                    onClick={() => setSelectedMethod("CREDIT_CARD")}
                    className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-all ${
                      selectedMethod === "CREDIT_CARD"
                        ? "border-blue-600 bg-blue-50/50 ring-1 ring-blue-600"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-indigo-100 text-indigo-700">
                        <CreditCard className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900">Kartu Debit / Kredit</p>
                        <p className="text-[11px] text-slate-500">Visa, Mastercard, JCB (3D Secure)</p>
                      </div>
                    </div>
                    <span className="h-4 w-4 rounded-full border border-slate-300 flex items-center justify-center">
                      {selectedMethod === "CREDIT_CARD" && <span className="h-2 w-2 rounded-full bg-blue-600" />}
                    </span>
                  </label>
                </div>

                {/* Display QR or VA info box */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-center space-y-2">
                  {selectedMethod === "QRIS" && (
                    <div className="space-y-2">
                      <div className="h-32 w-32 mx-auto bg-white p-2 rounded-xl border border-slate-300 flex items-center justify-center">
                        <QrCode className="h-24 w-24 text-slate-800" />
                      </div>
                      <p className="text-[11px] text-slate-600 font-medium">
                        Scan QRIS di atas dengan aplikasi e-wallet atau mobile banking apa saja.
                      </p>
                    </div>
                  )}

                  {selectedMethod === "VIRTUAL_ACCOUNT" && (
                    <div className="space-y-1.5 py-2">
                      <span className="text-[10px] text-slate-400 uppercase font-semibold">Nomor Virtual Account BCA:</span>
                      <p className="text-xl font-mono font-black text-slate-900 tracking-wider">
                        8802 0812 9982 7710
                      </p>
                      <p className="text-[11px] text-slate-500">Nama Rekening: SOLUSIKU ESCROW ID</p>
                    </div>
                  )}

                  {selectedMethod === "CREDIT_CARD" && (
                    <div className="space-y-1 py-2 text-left text-xs text-slate-600">
                      <p className="font-semibold text-slate-900">Hosted 3DS Simulation Mode</p>
                      <p className="text-[11px]">Sistem tidak menyimpan nomor kartu kredit/debit secara langsung sesuai standar PCI-DSS.</p>
                    </div>
                  )}
                </div>

                <Button
                  onClick={handleSimulatePayment}
                  disabled={processing}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-12 shadow-lg shadow-emerald-500/20 text-sm flex items-center justify-center gap-2"
                >
                  {processing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Memverifikasi Pembayaran via Webhook...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Konfirmasi Pembayaran ({formatIDR(paymentData.amount)})</span>
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Order Summary & Escrow Protection */}
          <div className="md:col-span-5 space-y-4">
            <Card className="border border-slate-200 bg-white">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                  <Receipt className="h-4 w-4 text-blue-600" />
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                    Rincian Tagihan Escrow
                  </h4>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Project:</span>
                    <span className="font-semibold text-slate-900 text-right line-clamp-1 max-w-[150px]">
                      {contract?.project?.title || "Project Solusiku"}
                    </span>
                  </div>

                  <div className="flex justify-between text-slate-600">
                    <span>Milestone:</span>
                    <span className="font-semibold text-slate-900 text-right line-clamp-1 max-w-[150px]">
                      {milestone?.title || `Milestone ${milestone?.order || 1}`}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-slate-100 space-y-1.5">
                    <div className="flex justify-between text-slate-600">
                      <span>Nilai Milestone:</span>
                      <span className="font-medium text-slate-800">{formatIDR(transaction.amount)}</span>
                    </div>

                    <div className="flex justify-between text-slate-500 text-[11px]">
                      <span>Biaya Platform (8%):</span>
                      <span>{formatIDR(transaction.platformFee)}</span>
                    </div>

                    <div className="flex justify-between text-emerald-700 font-semibold text-[11px] pt-1">
                      <span>Alokasi Payout Talenta:</span>
                      <span>{formatIDR(transaction.netAmount)}</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200 flex justify-between items-center text-sm">
                    <span className="font-black text-slate-900">Total Pembayaran:</span>
                    <span className="text-lg font-black text-blue-600">{formatIDR(paymentData.amount)}</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] leading-relaxed space-y-1">
                  <div className="flex items-center gap-1 font-bold">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    <span>Garansi Keamanan Escrow</span>
                  </div>
                  <p>
                    Uang Anda tidak langsung diberikan ke talenta. Dana diamankan di sistem Solusiku hingga Anda puas dengan hasil pekerjaan dan mengklik tombol setuju.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SimulatorPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-xs text-slate-400">Memuat checkout...</div>}>
      <SimulatorContent />
    </Suspense>
  );
}
