"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  MessageSquare,
  Send,
  Paperclip,
  CheckCheck,
  Briefcase,
  User,
  Loader2,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatDateTime } from "@/lib/utils";

function MessagesContent() {
  const searchParams = useSearchParams();
  const recipientIdParam = searchParams.get("recipientId");
  const projectIdParam = searchParams.get("projectId");

  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 1. Fetch current user & initial conversations
  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) {
          setCurrentUser(data.user);
          loadConversations(data.user.id);
        } else {
          setLoading(false);
        }
      });
  }, []);

  const loadConversations = async (userId: string) => {
    try {
      const res = await fetch("/api/messages");
      const data = await res.json();
      if (data?.conversations) {
        setConversations(data.conversations);

        // If recipientId provided in query, find or set as initial
        if (recipientIdParam) {
          const matched = data.conversations.find(
            (c: any) =>
              (c.clientId === recipientIdParam || c.talentId === recipientIdParam) &&
              (!projectIdParam || c.projectId === projectIdParam)
          );
          if (matched) {
            setActiveConvId(matched.id);
          }
        } else if (data.conversations.length > 0 && !activeConvId) {
          setActiveConvId(data.conversations[0].id);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // 2. Poll/fetch messages for active conversation
  useEffect(() => {
    if (!activeConvId) return;

    const fetchMessages = () => {
      fetch(`/api/messages?conversationId=${activeConvId}`)
        .then((res) => res.json())
        .then((data) => {
          if (data?.messages) {
            setMessages(data.messages);
          }
        });
    };

    fetchMessages();
    const interval = setInterval(fetchMessages, 4000); // Poll every 4 seconds for real-time updates
    return () => clearInterval(interval);
  }, [activeConvId]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || sending) return;

    setSending(true);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeConvId || undefined,
          recipientId: !activeConvId ? recipientIdParam : undefined,
          projectId: projectIdParam || undefined,
          content,
        }),
      });

      const data = await res.json();
      if (data?.message) {
        setContent("");
        setMessages((prev) => [...prev, data.message]);
        if (!activeConvId && data.message.conversationId) {
          setActiveConvId(data.message.conversationId);
          loadConversations(currentUser.id);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  const activeConv = conversations.find((c) => c.id === activeConvId);
  const otherParty = activeConv
    ? currentUser?.id === activeConv.clientId
      ? activeConv.talent
      : activeConv.client
    : null;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 flex flex-col">
      <div className="mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-6 flex-1 flex flex-col">
        <div className="mb-4">
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Pesan & Kolaborasi</h1>
          <p className="text-xs text-slate-500">Komunikasi aman langsung antara UMKM dan Talenta IT.</p>
        </div>

        <div className="flex-1 rounded-xl border border-slate-200/90 bg-white shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[600px] chat-workspace">
          {/* Conversation List Sidebar */}
          <div className="max-h-64 md:max-h-none md:col-span-4 xl:col-span-3 border-r border-slate-200/80 flex flex-col h-full bg-slate-50/50">
            <div className="p-4 border-b border-slate-200/80 bg-white">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Semua Obrolan ({conversations.length})
              </span>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {conversations.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  Belum ada riwayat percakapan. Mulai obrolan dari halaman detail project atau talenta.
                </div>
              ) : (
                conversations.map((c) => {
                  const counterpart =
                    currentUser?.id === c.clientId ? c.talent : c.client;
                  const isActive = c.id === activeConvId;
                  const lastMsg = c.messages[0];

                  return (
                    <button
                      key={c.id}
                      onClick={() => setActiveConvId(c.id)}
                      className={`w-full p-4 text-left transition-colors flex items-start gap-3 hover:bg-slate-100/70 ${
                        isActive ? "bg-blue-50/80 border-l-4 border-blue-600" : ""
                      }`}
                    >
                      <div className="h-10 w-10 rounded-full bg-slate-200 shrink-0 flex items-center justify-center font-bold text-xs text-slate-700 overflow-hidden">
                        {counterpart?.avatarUrl ? (
                          <img src={counterpart.avatarUrl} alt={counterpart.name} className="h-full w-full object-cover" />
                        ) : (
                          counterpart?.name.charAt(0) || "U"
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-slate-900 truncate">
                            {counterpart?.name || "Pengguna"}
                          </span>
                          {lastMsg && (
                            <span className="text-xs text-slate-400">
                              {formatDateTime(lastMsg.createdAt).slice(-5)}
                            </span>
                          )}
                        </div>

                        {c.project && (
                          <span className="text-xs text-blue-600 font-medium truncate block">
                             {c.project.title}
                          </span>
                        )}

                        <p className="text-xs text-slate-500 truncate mt-0.5">
                          {lastMsg ? lastMsg.content : "Percakapan baru..."}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Active Chat Window */}
          <div className="md:col-span-8 xl:col-span-6 flex flex-col h-full bg-white">
            {activeConvId || recipientIdParam ? (
              <>
                {/* Chat Header */}
                <div className="p-4 border-b border-slate-200/80 flex items-center justify-between bg-white">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-sm">
                      {otherParty?.name.charAt(0) || "T"}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">{otherParty?.name || "Diskusi Project"}</h4>
                      {activeConv?.project && (
                        <Link
                          href={`/projects/${activeConv.project.id}`}
                          className="text-xs text-blue-600 hover:underline flex items-center gap-1 font-medium"
                        >
                          <span>{activeConv.project.title}</span>
                          <ExternalLink className="h-2.5 w-2.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                {/* Message Bubbles Container */}
                <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50/40">
                  {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-xs text-slate-400 p-8">
                      <MessageSquare className="h-8 w-8 text-slate-300 mb-2" />
                      <span>Belum ada pesan. Mulai sapa dan diskusikan kebutuhan project!</span>
                    </div>
                  ) : (
                    messages.map((m) => {
                      const isMe = m.senderId === currentUser?.id;
                      return (
                        <div
                          key={m.id}
                          className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
                        >
                          <div
                            className={`max-w-[75%] rounded-2xl p-3 text-xs leading-relaxed space-y-1 shadow-xs ${
                              isMe
                                ? "corporate-chat-sent text-slate-800 rounded-tr-xs"
                                : "corporate-chat-received text-slate-800 border border-slate-200 rounded-tl-xs"
                            }`}
                          >
                            <p className="whitespace-pre-line">{m.content}</p>

                            {m.attachmentUrl && (
                              <a
                                href={m.attachmentUrl}
                                target="_blank"
                                rel="noreferrer"
                                className={`text-xs flex items-center gap-1 underline ${
                                  isMe ? "text-blue-700" : "text-blue-600"
                                }`}
                              >
                                <Paperclip className="h-3 w-3" />
                                <span>{m.attachmentName || "Lampiran File"}</span>
                              </a>
                            )}
                          </div>
                          <span className="text-xs text-slate-400 mt-0.5 px-1">
                            {formatDateTime(m.createdAt).slice(-5)}
                          </span>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Chat Input */}
                <form
                  onSubmit={handleSendMessage}
                  className="p-3 border-t border-slate-200/80 bg-white flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Tulis pesan untuk talenta / UMKM..."
                    aria-label="Tulis pesan" id="message-content" className="min-w-0 flex-1 h-11 rounded-xl border border-slate-300 px-4 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                  />
                  <Button
                    type="submit"
                    disabled={sending || !content.trim()}
                    className="h-11 px-5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center gap-1.5 shrink-0"
                  >
                    {sending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <span>Kirim</span>
                        <Send className="h-3.5 w-3.5" />
                      </>
                    )}
                  </Button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
                <MessageSquare className="h-12 w-12 text-slate-200 mb-2" />
                <h4 className="font-bold text-slate-700 text-sm">Pilih Percakapan</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-xs">
                  Pilih salah satu obrolan dari daftar di sebelah kiri untuk melihat pesan.
                </p>
              </div>
            )}
          </div>
          <aside className="hidden xl:block xl:col-span-3 border-l border-slate-200 p-6"><p className="eyebrow">PROJECT CONTEXT</p><h2 className="text-lg font-semibold mt-5">{activeConv?.project?.title || "Percakapan profesional"}</h2><p className="text-sm text-slate-500 mt-4">Gunakan diskusi untuk menyepakati kebutuhan dan meninjau hasil pekerjaan.</p>{activeConv?.project && <Link href={`/projects/${activeConv.project.id}`} className="block text-sm text-blue-600 mt-6">Buka milestone & pembayaran ?</Link>}<div className="border-t border-slate-200 mt-8 pt-5"><p className="text-xs font-medium">Tetap dalam konteks project</p><p className="text-xs text-slate-500 mt-2">Detail deadline dan status pembayaran tersedia pada workspace project terkait.</p></div></aside>
        </div>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-xs text-slate-400">Memuat pesan...</div>}>
      <MessagesContent />
    </Suspense>
  );
}
