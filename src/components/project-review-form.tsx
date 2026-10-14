"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Star, Loader2, Send, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";

export function ProjectReviewForm({
  projectId,
  contractId,
  receiverId,
  roleType,
}: {
  projectId: string;
  contractId: string;
  receiverId: string;
  roleType: "CLIENT_TO_TALENT" | "TALENT_TO_CLIENT";
}) {
  const router = useRouter();
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment || comment.trim().length < 5) {
      setError("Ulasan minimal 5 karakter");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          contractId,
          receiverId,
          rating,
          comment,
          roleType,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mengirimkan review");
      }

      setSubmitted(true);
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Gagal mengirimkan review");
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
        <span>Terima kasih! Ulasan dan rating Anda telah berhasil disimpan.</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="p-4 rounded-2xl bg-blue-50/50 border border-blue-200 space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="font-bold text-slate-900 text-sm">
          {roleType === "CLIENT_TO_TALENT"
            ? "Beri Ulasan untuk Talenta IT"
            : "Beri Ulasan untuk Klien UMKM"}
        </h4>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              onMouseEnter={() => setHoverRating(star)}
              onMouseLeave={() => setHoverRating(0)}
              className="p-1 focus:outline-none transition-transform hover:scale-110"
            >
              <Star
                className={`h-5 w-5 ${
                  (hoverRating || rating) >= star
                    ? "fill-amber-400 text-amber-400"
                    : "text-slate-300"
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 text-rose-700 text-xs flex items-center gap-1.5">
          <AlertCircle className="h-3.5 w-3.5" />
          <span>{error}</span>
        </div>
      )}

      <div>
        <label className="text-xs font-semibold text-slate-700 block mb-1">
          Ceritakan Pengalaman Kerjasama Anda:
        </label>
        <Textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={3}
          placeholder="Bagikan kepuasan Anda mengenai komunikasi, kualitas pekerjaan, dan ketepatan waktu..."
          required
        />
      </div>

      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={loading || !comment.trim()}
          size="sm"
          className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5 mr-1" />}
          Kirim Ulasan & Rating
        </Button>
      </div>
    </form>
  );
}
