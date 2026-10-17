"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Sparkles, Plus, PanelLeft, ArrowUp, ArrowLeft, Trash2, Copy, Check, Loader2, Globe, Briefcase, Code2, X } from "lucide-react";
import styles from "./consultation.module.css";

type Perspective = "all" | "client" | "freelancer";
interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  priceEstimate?: { hasEstimate: boolean; formatted?: string; duration?: string; complexity?: string };
  keyTips?: string[];
  followUps?: string[];
}
interface Conversation { id: string; title: string; updatedAt: number; perspective: Perspective; messages: ChatMessage[] }
const STORAGE_KEY = "solusiku.consultations.v1";
const suggestions = [
  { label: "Estimasi biaya website", icon: Globe, prompt: "Berapa estimasi biaya website company profile untuk UMKM?" },
  { label: "Tentukan rate freelance", icon: Briefcase, prompt: "Bantu saya menentukan rate freelance developer yang wajar." },
  { label: "Rencanakan proyek IT", icon: Code2, prompt: "Bantu saya merencanakan proyek aplikasi dari kebutuhan sampai budget." },
];
function isConversation(value: unknown): value is Conversation {
  if (!value || typeof value !== "object") return false;
  const c = value as Conversation;
  return typeof c.id === "string" && typeof c.title === "string" && typeof c.updatedAt === "number" && ["all", "client", "freelancer"].includes(c.perspective) && Array.isArray(c.messages) && c.messages.every(m => m && typeof m.id === "string" && ["user", "assistant"].includes(m.role) && typeof m.content === "string");
}
export function AIConsultationWorkspace({ userId }: { userId: string }) {
  const storageKey = `${STORAGE_KEY}:${userId}`;
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [perspective, setPerspective] = useState<Perspective>("all");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [sidebar, setSidebar] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inFlight = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const active = conversations.find(c => c.id === activeId);
  const messages = active?.messages ?? [];

  useEffect(() => {
    const hydrate = window.setTimeout(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const saved: unknown = JSON.parse(raw);
        if (!Array.isArray(saved) || !saved.every(isConversation)) throw new Error("Invalid history");
        setConversations(saved);
      }
    } catch { setNotice("Riwayat tidak dapat dimuat. Penyimpanan browser mungkin tidak tersedia."); }
    setReady(true);
    }, 0);
    return () => { clearTimeout(hydrate); controller.current?.abort(); };
  }, [storageKey]);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(storageKey, JSON.stringify(conversations)); }
    catch { queueMicrotask(() => setNotice("Riwayat belum tersimpan: penyimpanan browser penuh atau tidak tersedia.")); }
  }, [conversations, ready, storageKey]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "instant", block: "end" }); }, [active, busy]);
  // Adjust textarea height automatically
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 140)}px`;
    }
  }, [input]);
  // Close drawer on Escape
  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setSidebar(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);

  function newChat() { setActiveId(null); setInput(""); setSidebar(false); textareaRef.current?.focus(); }
  function removeChat(id: string) {
    if (!window.confirm("Hapus percakapan ini? Riwayat yang dihapus tidak dapat dikembalikan.")) return;
    setConversations(prev => prev.filter(c => c.id !== id));
    if (activeId === id) newChat();
  }
  async function sendMessage(prompt?: string) {
    const text = (prompt ?? input).trim();
    if (!text || inFlight.current || !ready) return;
    inFlight.current = true;
    const id = activeId ?? crypto.randomUUID();
    const nextMessages: ChatMessage[] = [...messages, { id: crypto.randomUUID(), role: "user", content: text }];
    const role = active?.perspective ?? perspective;
    setConversations(prev => [{ id, title: active?.title ?? text.slice(0, 64), updatedAt: Date.now(), perspective: role, messages: nextMessages }, ...prev.filter(c => c.id !== id)]);
    setActiveId(id); setInput(""); setBusy(true);
    const abort = new AbortController();
    controller.current = abort;
    const timeout = window.setTimeout(() => abort.abort(), 90000);
    try {
      const response = await fetch("/api/ai/chat", { method: "POST", headers: { "Content-Type": "application/json" }, signal: abort.signal, body: JSON.stringify({ messages: nextMessages.map(({ role, content }) => ({ role, content })), rolePerspective: role }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Balasan AI belum tersedia.");
      const reply: ChatMessage = { id: crypto.randomUUID(), role: "assistant", content: typeof data.reply === "string" ? data.reply : "Respons tidak dapat ditampilkan.", priceEstimate: data.priceEstimate, keyTips: data.keyTips, followUps: data.followUps };
      setConversations(prev => prev.map(c => c.id === id ? { ...c, updatedAt: Date.now(), messages: [...c.messages, reply] } : c));
    } catch (error) {
      setNotice(error instanceof Error && error.name !== "AbortError" ? error.message : "Permintaan terhenti atau terlalu lama. Silakan coba lagi.");
    } finally { clearTimeout(timeout); inFlight.current = false; setBusy(false); textareaRef.current?.focus(); }
  }
  async function copyMessage(message: ChatMessage) {
    try { await navigator.clipboard.writeText(message.content); setCopied(message.id); setTimeout(() => setCopied(null), 2000); }
    catch { // Clipboard unavailable or denied
      setNotice("Teks tidak dapat disalin. Izinkan akses clipboard di browser.");
    }
  }
  return <div className={styles.workspace}>
    {sidebar && <button id="close-history-overlay" className={styles.backdrop} aria-label="Tutup riwayat" onClick={() => setSidebar(false)} />}
    <aside id="consultation-history" className={`${styles.side} ${sidebar ? styles.sideOpen : ""} ${desktopCollapsed ? styles.sideCollapsed : ""}`} aria-label="Riwayat percakapan">
      <div className={styles.brand}>
        <Image src="/brand/solusiku-icon.png" alt="Solusiku AI" width={22} height={22} priority />
        <span>Solusiku AI</span>
        <button id="close-history" className={styles.iconButton} aria-label="Sembunyikan riwayat" onClick={() => { setSidebar(false); setDesktopCollapsed(true); }}><PanelLeft size={18} /></button>
      </div>
      <button id="new-conversation" className={styles.newChat} onClick={newChat} disabled={busy || !ready}><Plus size={16} />Obrolan baru</button>
      <div className={styles.history}><div className={styles.historyLabel}>Percakapan kamu</div>
        {!conversations.length && <p className={styles.emptyHistory}>Mulai obrolan pertamamu.<br />Riwayat akan muncul di sini.</p>}
        {conversations.map(c => <div key={c.id} className={`${styles.historyRow} ${activeId === c.id ? styles.selected : ""}`}>
          <button id={`history-${c.id}`} className={styles.historyOpen} title={c.title} aria-current={activeId === c.id ? "true" : undefined} disabled={busy} onClick={() => { setActiveId(c.id); setPerspective(c.perspective); setInput(""); setSidebar(false); }}>{c.title}</button>
          <button id={`delete-${c.id}`} className={styles.iconButton} aria-label={`Hapus ${c.title}`} disabled={busy} onClick={() => removeChat(c.id)}><Trash2 size={13} /></button>
        </div>)}
      </div>
      <div><p className={styles.sideNote}>Tersimpan di browser ini.<br />Tidak disinkronkan ke akun.</p><Link href="/" className={styles.sideLink}><ArrowLeft size={14} />Kembali ke Solusiku</Link></div>
    </aside>
    <section className={styles.main} aria-label="Konsultasi AI">
      <header className={styles.header}>
        <div className={styles.headerTitle}>
          <button id="open-history" className={`${styles.iconButton} ${desktopCollapsed ? "" : styles.mobileToggle}`} aria-label="Buka riwayat" aria-controls="consultation-history" onClick={() => { setSidebar(true); setDesktopCollapsed(false); }}><PanelLeft size={19} /></button>
          <Image src="/brand/solusiku-icon.png" alt="" width={20} height={20} />
          <span>{active ? active.title : "Solusiku AI Consultant"}</span>
        </div>
        <select id="consultation-perspective" aria-label="Sudut pandang konsultasi" value={active?.perspective ?? perspective} disabled={busy} onChange={e => { const value = e.target.value as Perspective; setPerspective(value); if (activeId) setConversations(prev => prev.map(c => c.id === activeId ? { ...c, perspective: value } : c)); }}><option value="all">Untuk siapa saja</option><option value="client">Sebagai klien</option><option value="freelancer">Sebagai freelancer</option></select>
      </header>
      <div className={styles.scroll}>
        {!messages.length ? <div className={styles.welcome}>
          <div className={styles.welcomeBadge}>
            <Image src="/brand/solusiku-icon.png" alt="" width={16} height={16} />
            <span>Solusiku AI Consultant</span>
          </div>
          <h1>Ada ide yang ingin<br /><span className={styles.gradientText}>kita wujudkan?</span></h1>
          <p>Bahas estimasi budget, cari arahan teknis, atau rencanakan proyek IT kamu secara interaktif.<br />Mulai dari satu pertanyaan.</p>
          <div className={styles.suggestions}>{suggestions.map(({ label, icon: Icon, prompt }, i) => <button id={`suggestion-${i}`} key={label} disabled={busy || !ready} onClick={() => sendMessage(prompt)}><Icon size={14} />{label}</button>)}</div>
        </div> : <div className={styles.thread}>
          <h1 className="sr-only">{active?.title}</h1>
          {messages.map(m => <article key={m.id} className={`${styles.message} ${m.role === "user" ? styles.user : ""}`} aria-label={m.role === "user" ? "Pesan kamu" : "Balasan Solusiku AI"}>
            {m.role === "user" ? <div className={styles.userText}>{m.content}</div> : <div>
              <div className={styles.assistantLabel}>
                <div className={styles.assistantAvatar}><Image src="/brand/solusiku-icon.png" alt="Solusiku AI" width={16} height={16} /></div>
                <span>Solusiku AI</span>
              </div>
              <div className={styles.reply}>{m.content.split(/(\*\*[^*]+\*\*)/g).map((part, i) => part.startsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : part)}</div>
              {m.priceEstimate?.hasEstimate && <div className={styles.estimate}>Estimasi biaya<strong>{m.priceEstimate.formatted}</strong>{m.priceEstimate.duration}</div>}
              {Array.isArray(m.keyTips) && !!m.keyTips.length && <ul className={styles.tips}>{m.keyTips.map((tip, i) => <li key={i}>{tip}</li>)}</ul>}
              {Array.isArray(m.followUps) && <div className={styles.followups}>{m.followUps.map((q, i) => <button id={`followup-${m.id}-${i}`} key={i} disabled={busy} onClick={() => sendMessage(q)}>{q}</button>)}</div>}
              <button id={`copy-${m.id}`} className={styles.iconButton} aria-label="Salin balasan" onClick={() => copyMessage(m)}>{copied === m.id ? <Check size={14} /> : <Copy size={14} />}</button>
            </div>}
          </article>)}
          {busy && <div role="status" className={styles.loading}><Loader2 className={styles.spin} size={16} />Sedang menyiapkan jawaban...</div>}
          <div ref={endRef} />
        </div>}
      </div>
      <div className={styles.composerArea}>
        {notice && <div role="alert" className={styles.notice}>{notice}<button id="dismiss-chat-notice" className={styles.iconButton} aria-label="Tutup pemberitahuan" onClick={() => setNotice("")}><X size={12} /></button></div>}
        <form className={styles.composer} onSubmit={e => { e.preventDefault(); void sendMessage(); }}>
          <textarea id="consultation-input" ref={textareaRef} rows={1} maxLength={8000} aria-label="Pesan untuk Solusiku AI" placeholder="Tanyakan apa saja tentang proyek IT..." value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void sendMessage(); } }} />
          <div className={styles.composerBottom}>
            <span className={styles.composerHint}><Sparkles size={12} />Konsultan proyek IT kamu</span>
            <button id="send-consultation" type="submit" className={styles.send} aria-label="Kirim pesan" disabled={!input.trim() || busy || !ready}>{busy ? <Loader2 size={17} className={styles.spin} /> : <ArrowUp size={19} />}</button>
          </div>
        </form>
        <p className={styles.disclaimer}>AI bisa keliru. Jadikan estimasi sebagai referensi, bukan penawaran final.</p>
      </div>
    </section>
  </div>;
}

