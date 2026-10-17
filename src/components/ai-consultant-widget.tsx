"use client";

import { useState, useRef, useEffect } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  X,
  Send,
  Sparkles,
  Bot,
  User,
  Loader2,
  RotateCcw,
  ExternalLink,
  ChevronRight,
  DollarSign,
  Clock,
  Lightbulb,
  ArrowUpRight,
} from "lucide-react";

let widgetMsgSeq = 0;
function createWidgetMsgId(prefix: string): string {
  widgetMsgSeq += 1;
  return `${prefix}-${widgetMsgSeq}`;
}

function getWidgetTimestamp(): string {
  return new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  priceEstimate?: {
    hasEstimate: boolean;
    formatted?: string;
    duration?: string;
    complexity?: string;
  };
  keyTips?: string[];
  followUps?: string[];
  timestamp: string;
}

const STARTER_PROMPTS = [
  {
    label: "💰 Harga Web Company Profile",
    prompt: "Berapa kisaran harga jasa pembuatan website company profile modern dan apa saja rincian fiturnya?",
    role: "client",
  },
  {
    label: "📱 Biaya Aplikasi Kasir / POS",
    prompt: "Berapa estimasi biaya dan durasi pembuatan aplikasi kasir (POS) mobile Android untuk toko ritel?",
    role: "client",
  },
  {
    label: "⏱️ Rate Freelance IT Indonesia",
    prompt: "Berapa standar rate per jam atau per hari untuk freelancer Web Developer (React/Next.js) di Indonesia?",
    role: "freelancer",
  },
  {
    label: "🛡️ Tips Cegah Scope Creep",
    prompt: "Bagaimana cara freelancer melindungi diri dari revisi berlebihan (scope creep) dari klien?",
    role: "freelancer",
  },
  {
    label: "🤝 Cara Nego & Bikin Kontrak",
    prompt: "Bagaimana tips menentukan termin pembayaran (DP dan milestone) yang aman untuk klien dan freelancer?",
    role: "all",
  },
  {
    label: "⚡ Tech Stack Terbaik untuk MVP",
    prompt: "Rekomendasi tech stack tercepat dan paling hemat biaya untuk membuat aplikasi MVP bisnis?",
    role: "all",
  },
];

export function AIConsultantWidget() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [rolePerspective, setRolePerspective] = useState<"all" | "client" | "freelancer">("all");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Halo! Saya **Solusiku AI Consultant** 🤖.\n\nSaya siap membantu Anda menghitung **estimasi harga proyek IT**, durasi pengerjaan, **standar rate freelancer**, hingga tips negosiasi dan kontrak kerja di Indonesia.\n\nSilakan tanyakan kebutuhan proyek atau pilih topik cepat di bawah:",
      followUps: [
        "Berapa harga bikin web company profile?",
        "Berapa biaya bikin aplikasi mobile kasir?",
        "Berapa standar rate programmer freelance?",
      ],
      timestamp: "Baru saja",
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  const sendMessage = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || busy) return;

    const userMsg: ChatMessage = {
      id: createWidgetMsgId("user"),
      role: "user",
      content: text,
      timestamp: getWidgetTimestamp(),
    };

    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setInput("");
    setBusy(true);

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newHistory.map((m) => ({ role: m.role, content: m.content })),
          rolePerspective,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Gagal menghubungi asisten AI.");
      }

      const botMsg: ChatMessage = {
        id: createWidgetMsgId("assistant"),
        role: "assistant",
        content: data.reply || "Maaf, respon tidak dapat ditampilkan.",
        priceEstimate: data.priceEstimate,
        keyTips: data.keyTips,
        followUps: data.followUps,
        timestamp: getWidgetTimestamp(),
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err: unknown) {
      const messageText = err instanceof Error ? err.message : "Terjadi kendala jaringan saat memproses pertanyaan Anda.";
      const errorMsg: ChatMessage = {
        id: createWidgetMsgId("err"),
        role: "assistant",
        content: `${messageText} Silakan coba tanyakan kembali.`,
        timestamp: getWidgetTimestamp(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setBusy(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const resetChat = () => {
    setMessages([
      {
        id: "welcome-reset",
        role: "assistant",
        content:
          "Sesi baru dimulai! Tanyakan apa pun seputar harga proyek IT, standar rate freelancer, rekomendasi teknologi, atau strategi negosiasi kontrak.",
        followUps: [
          "Berapa harga bikin web company profile?",
          "Berapa biaya bikin aplikasi mobile kasir?",
          "Berapa standar rate programmer freelance?",
        ],
        timestamp: getWidgetTimestamp(),
      },
    ]);
  };

  if (pathname === "/konsultasi") {
    return null;
  }

  return (
    <>
      {/* Floating Trigger Button */}
      {!isOpen && (
        <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 flex items-center gap-3">
          <button
            onClick={() => setIsOpen(true)}
            className="group flex items-center gap-3 bg-blue-600 hover:bg-blue-700 text-white pl-4 pr-5 py-3 rounded-full shadow-lg hover:shadow-xl transition-all duration-200 border border-blue-500/30 active:scale-95"
            aria-label="Buka Chatbot Konsultasi Harga & IT"
          >
            <div className="relative flex items-center justify-center">
              <Bot className="h-5 w-5 text-white animate-pulse" />
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
            </div>
            <div className="text-left">
              <span className="block text-xs font-semibold uppercase tracking-wider text-blue-200">
                Solusiku AI
              </span>
              <span className="text-sm font-medium leading-none">
                Konsultasi Harga IT
              </span>
            </div>
          </button>
        </div>
      )}

      {/* Floating Chat Modal / Drawer */}
      {isOpen && (
        <div className="fixed bottom-20 md:bottom-6 right-2 sm:right-6 z-50 w-[calc(100vw-16px)] sm:w-[440px] h-[600px] max-h-[calc(100vh-100px)] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white px-4 py-3.5 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center backdrop-blur-xs border border-white/20">
                <Sparkles className="h-4 w-4 text-amber-300" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-semibold text-white">Solusiku AI Consultant</h3>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-1.5 py-0.2 rounded font-mono">
                    Online
                  </span>
                </div>
                <p className="text-[11px] text-blue-100 flex items-center gap-1">
                  <span>Gemini 3.5 Flash</span> &bull; <span>Konsultasi Bebas Biaya</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 text-white/80">
              <button
                onClick={resetChat}
                title="Reset percakapan"
                className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-white"
                aria-label="Mulai ulang chat"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <Link
                href="/konsultasi"
                title="Buka halaman konsultasi penuh"
                className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-white"
                aria-label="Halaman konsultasi penuh"
              >
                <ExternalLink className="h-4 w-4" />
              </Link>
              <button
                onClick={() => setIsOpen(false)}
                title="Tutup chat"
                className="p-1.5 hover:bg-white/10 rounded-lg transition-colors text-white"
                aria-label="Tutup jendela chat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Perspective Selector Bar */}
          <div className="bg-slate-50 border-b border-slate-200 px-3 py-1.5 flex items-center justify-between text-xs shrink-0">
            <span className="text-slate-500 text-[11px] font-medium">Sudut Pandang:</span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setRolePerspective("all")}
                className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                  rolePerspective === "all"
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 hover:bg-slate-200"
                }`}
              >
                Semua
              </button>
              <button
                onClick={() => setRolePerspective("client")}
                className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                  rolePerspective === "client"
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 hover:bg-slate-200"
                }`}
              >
                Untuk Klien
              </button>
              <button
                onClick={() => setRolePerspective("freelancer")}
                className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                  rolePerspective === "freelancer"
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 hover:bg-slate-200"
                }`}
              >
                Untuk Freelancer
              </button>
            </div>
          </div>

          {/* Chat Messages Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50 text-slate-800 text-sm">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-2.5 ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {m.role === "assistant" && (
                  <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-xs ${
                    m.role === "user"
                      ? "bg-blue-600 text-white rounded-br-xs"
                      : "bg-white border border-slate-200 text-slate-800 rounded-tl-xs"
                  }`}
                >
                  {/* Message Content formatted */}
                  <div className="whitespace-pre-wrap space-y-1.5">
                    {formatMarkdownText(m.content)}
                  </div>

                  {/* Price Estimate Card (if present) */}
                  {m.priceEstimate?.hasEstimate && (
                    <div className="mt-3 p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-slate-800 space-y-1">
                      <div className="flex items-center gap-1.5 text-emerald-800 font-semibold text-xs">
                        <DollarSign className="h-3.5 w-3.5" />
                        <span>Estimasi Kisaran Biaya</span>
                      </div>
                      <p className="text-sm font-bold text-emerald-700">
                        {m.priceEstimate.formatted}
                      </p>
                      <div className="flex items-center gap-3 text-[11px] text-slate-600 pt-1 border-t border-emerald-100">
                        {m.priceEstimate.duration && (
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3 text-emerald-600" />
                            {m.priceEstimate.duration}
                          </span>
                        )}
                        {m.priceEstimate.complexity && (
                          <span>Kompleksitas: <strong>{m.priceEstimate.complexity}</strong></span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Key Tips list (if present) */}
                  {m.keyTips && m.keyTips.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-slate-100 space-y-1">
                      <div className="flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                        <Lightbulb className="h-3 w-3" />
                        <span>Tips Solusiku:</span>
                      </div>
                      <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside">
                        {m.keyTips.map((tip, i) => (
                          <li key={i}>{tip}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Follow-up question chips */}
                  {m.followUps && m.followUps.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-1.5">
                      <p className="text-[11px] font-medium text-slate-500">Tanyakan lanjutan:</p>
                      <div className="flex flex-col gap-1">
                        {m.followUps.map((q, i) => (
                          <button
                            key={i}
                            disabled={busy}
                            onClick={() => sendMessage(q)}
                            className="text-left text-xs bg-slate-100 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 hover:border-blue-200 rounded-lg px-2.5 py-1.5 transition-colors flex items-center justify-between group"
                          >
                            <span>{q}</span>
                            <ChevronRight className="h-3 w-3 text-slate-400 group-hover:text-blue-600 shrink-0 ml-1" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div
                    className={`text-[10px] mt-1 text-right ${
                      m.role === "user" ? "text-blue-200" : "text-slate-400"
                    }`}
                  >
                    {m.timestamp}
                  </div>
                </div>

                {m.role === "user" && (
                  <div className="w-7 h-7 rounded-full bg-slate-800 text-white flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))}

            {busy && (
              <div className="flex gap-2.5 justify-start">
                <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-xs px-4 py-3 shadow-xs flex items-center gap-2 text-slate-500 text-xs">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
                  <span>Solusiku AI sedang menganalisis estimasi...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Starter Chips (Shown when only 1 or 2 messages) */}
          {messages.length <= 2 && (
            <div className="px-3 py-2 bg-white border-t border-slate-100 overflow-x-auto whitespace-nowrap flex gap-1.5 shrink-0">
              {STARTER_PROMPTS.filter(
                (p) => rolePerspective === "all" || p.role === "all" || p.role === rolePerspective
              ).map((p, idx) => (
                <button
                  key={idx}
                  disabled={busy}
                  onClick={() => sendMessage(p.prompt)}
                  className="inline-block text-xs font-medium bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 px-2.5 py-1 rounded-full border border-slate-200 transition-colors"
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}

          {/* Input & Action Bar */}
          <div className="p-3 bg-white border-t border-slate-200 shrink-0 space-y-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex items-end gap-2"
            >
              <div className="flex-1 relative">
                <textarea
                  ref={inputRef}
                  rows={2}
                  value={input}
                  disabled={busy}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder="Ketik pertanyaan proyek atau estimasi harga... (Enter untuk kirim)"
                  className="w-full text-xs sm:text-sm p-2.5 border border-slate-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent leading-relaxed"
                />
              </div>
              <button
                type="submit"
                disabled={busy || !input.trim()}
                className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white p-2.5 rounded-xl transition-colors h-[48px] w-[48px] flex items-center justify-center shrink-0 active:scale-95"
                aria-label="Kirim pesan"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </button>
            </form>

            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
              <span className="flex items-center gap-1">
                <Sparkles className="h-3 w-3 text-blue-600" />
                Estimasi berbasis pasar IT Indonesia
              </span>
              <div className="flex items-center gap-2">
                <Link
                  href="/projects/create"
                  className="text-blue-600 hover:underline font-medium inline-flex items-center gap-0.5"
                >
                  Buat Project <ArrowUpRight className="h-3 w-3" />
                </Link>
                <span>&bull;</span>
                <Link
                  href="/talents"
                  className="text-slate-600 hover:underline font-medium inline-flex items-center gap-0.5"
                >
                  Cari Talent
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Helper to render basic markdown bold and bullet points safely
 */
function formatMarkdownText(text: string) {
  const lines = text.split("\n");
  return lines.map((line, idx) => {
    // Bold matching **text**
    const parts = line.split(/(\*\*.*?\*\*)/g);
    const formattedLine = parts.map((part, pIdx) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={pIdx} className="font-semibold">{part.slice(2, -2)}</strong>;
      }
      return part;
    });

    if (line.trim().startsWith("- ") || line.trim().startsWith("* ")) {
      return (
        <div key={idx} className="flex items-start gap-1.5 pl-2 my-0.5">
          <span className="text-blue-600 font-bold">&bull;</span>
          <span className="flex-1">{formattedLine}</span>
        </div>
      );
    }

    if (line.trim().startsWith("### ")) {
      return (
        <h4 key={idx} className="text-sm font-bold text-slate-900 mt-2 mb-1">
          {line.replace("### ", "")}
        </h4>
      );
    }

    if (!line.trim()) {
      return <div key={idx} className="h-1.5" />;
    }

    return <p key={idx}>{formattedLine}</p>;
  });
}
