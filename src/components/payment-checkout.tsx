"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, ReceiptText, CheckCircle2, Loader2, Printer } from "lucide-react";
import { openMidtransPopup } from "@/lib/midtrans-popup";
import { formatIDR } from "@/lib/utils";
import s from "./payment-checkout.module.css";
interface CheckoutData { orderId: string; invoice: string; amount: number; status: string; paidAt: string | null; method: string | null; token: string | null; clientKey: string; production: boolean; customer: string; milestone: string; project: string; projectId: string; talent: string }
export function PaymentCheckout({ data }: { data: CheckoutData }) {
  const [status, setStatus] = useState(data.status);
  const [paidAt, setPaidAt] = useState(data.paidAt);
  const [method, setMethod] = useState(data.method);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const lock = useRef(false);
  const projectUrl = data.projectId ? `/projects/${data.projectId}` : "/projects";
  async function verify() {
    if (lock.current) return;
    lock.current = true; setBusy(true); setNotice("");
    try {
      const response = await fetch(`/api/payments/${encodeURIComponent(data.orderId)}/status`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setStatus(result.status); setPaidAt(result.paidAt); setMethod(result.method);
      if (result.status === "PENDING") setNotice("Pembayaran belum terkonfirmasi. Jika sudah membayar, tunggu sebentar lalu periksa kembali.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Gagal memeriksa pembayaran."); }
    finally { lock.current = false; setBusy(false); }
  }
  async function pay() {
    if (lock.current) return;
    lock.current = true; setBusy(true); setNotice("");
    const finish = () => { lock.current = false; setBusy(false); void verify(); };
    try {
      await openMidtransPopup(data.token ?? "", data.clientKey, data.production ? "https://app.midtrans.com/snap/snap.js" : "https://app.sandbox.midtrans.com/snap/snap.js", { onSuccess: finish, onPending: finish, onClose: finish, onError: finish });
    } catch (error) { lock.current = false; setBusy(false); setNotice(error instanceof Error ? error.message : "Popup tidak tersedia."); }
  }
  const paid = status === "PAID";
  return <div className={s.page}>
    <Link className={s.back} href={projectUrl}><ArrowLeft size={15} />Kembali ke proyek</Link>
    <div className={s.steps}>01 Ringkasan pesanan &nbsp; / &nbsp; 02 Pembayaran &nbsp; / &nbsp; 03 Kwitansi</div>
    <span className={s.badge}><ShieldCheck size={14} />{data.production ? "Pembayaran melalui Midtrans" : "SANDBOX · Pembayaran uji coba"}</span>
    <h1 className={s.heading}>{paid ? "Pembayaran terkonfirmasi." : "Selesaikan pembayaran jasa."}</h1>
    <p className={s.sub}>{paid ? "Bukti pembayaranmu siap. Simpan untuk dokumentasi proyek." : "Periksa rincian pesanan, lalu pilih metode pembayaran yang kamu inginkan."}</p>
    {paid ? <section className={`${s.card} ${s.receipt}`} aria-label="Kwitansi pembayaran">
      <CheckCircle2 size={35} className={s.icon} /><h2>Kwitansi pembayaran</h2><p className={s.sub}>Solusiku · {data.invoice}</p>
      {!data.production && <p className={s.notice}>BUKTI SIMULASI SANDBOX (bukan pembayaran uang nyata).</p>}
      <div className={s.row}><span>Dibayar oleh</span><strong>{data.customer}</strong></div>
      <div className={s.row}><span>Talenta</span><strong>{data.talent}</strong></div>
      <div className={s.row}><span>Proyek</span><strong>{data.project}</strong></div>
      <div className={s.row}><span>Milestone</span><strong>{data.milestone}</strong></div>
      <div className={s.row}><span>Nomor pesanan</span><strong>{data.orderId}</strong></div>
      <div className={s.row}><span>Tanggal pembayaran</span><strong>{paidAt ? new Date(paidAt).toLocaleString("id-ID") : "-"}</strong></div>
      <div className={s.row}><span>Metode</span><strong>{method?.replaceAll("_", " ").toUpperCase() || "Midtrans"}</strong></div>
      <div className={`${s.row} ${s.total}`}><span>Total dibayar</span><strong>{formatIDR(data.amount)}</strong></div>
      <div className={s.actions}><button id="print-payment-receipt" className={s.primary} onClick={() => window.print()}><Printer size={16} />Cetak / Simpan PDF</button><Link href={projectUrl} className={s.secondary}>Kembali ke proyek</Link></div>
    </section> : <div className={s.grid}>
      <section className={s.card}><h2>Rincian pesanan</h2><div className={s.service}><strong>{data.milestone}</strong><p>{data.project}</p></div><div className={s.row}><span>Disediakan oleh</span><strong>{data.talent}</strong></div><div className={s.row}><span>Pemesan</span><strong>{data.customer}</strong></div><div className={s.row}><span>Invoice</span><strong>{data.invoice}</strong></div><p className={s.note}>Pembayaran ini hanya untuk milestone yang tercantum. Milestone berikutnya dibayar secara terpisah.</p></section>
      <section className={s.card}><h2>Ringkasan pembayaran</h2><div className={s.row}><span>Biaya jasa</span><strong>{formatIDR(data.amount)}</strong></div><div className={`${s.row} ${s.total}`}><span>Total pembayaran</span><strong>{formatIDR(data.amount)}</strong></div><p className={s.note}>Biaya platform sudah termasuk dalam nilai jasa, bukan biaya tambahan di checkout ini.</p>
        {status === "PENDING" ? <button id="checkout-pay" className={s.primary} disabled={busy || !data.token} onClick={pay}>{busy ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}Bayar sekarang</button> : <p className={s.notice}>Pembayaran {status === "EXPIRED" ? "kedaluwarsa" : "gagal"}. Kembali ke proyek untuk membuat checkout baru.</p>}
        <button id="check-payment-status" className={s.secondary} disabled={busy} onClick={verify}><ReceiptText size={16} />{busy ? "Memeriksa..." : "Saya sudah bayar, cek status"}</button>
        <p className={s.note}>Metode pembayaran dipilih di popup Midtrans. Kwitansi diterbitkan setelah konfirmasi server.</p>
        {notice && <p role="status" className={s.notice}>{notice}</p>}
      </section>
    </div>}
  </div>;
}
