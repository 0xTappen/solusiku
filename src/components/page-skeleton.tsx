"use client";

import React from "react";
import { Skeleton } from "@/components/ui/primitives";

export function RouteTransition({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`solusiku-route-enter ${className}`}>
      {children}
    </div>
  );
}

export function PageSkeleton({
  title = true,
  cardsCount = 3,
  type = "default",
}: {
  title?: boolean;
  cardsCount?: number;
  type?: "default" | "table" | "detail" | "dashboard";
}) {
  return (
    <div
      role="status"
      aria-label="Memuat halaman"
      className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-8"
    >
      <span className="sr-only">Memuat konten, mohon tunggu...</span>

      {title && (
        <div className="space-y-3">
          <Skeleton className="h-8 max-w-xs rounded-md" />
          <Skeleton className="h-4 max-w-md rounded" />
        </div>
      )}

      {type === "dashboard" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="corporate-card p-5 space-y-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-32" />
                <Skeleton className="h-3 w-40" />
              </div>
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="corporate-card lg:col-span-2 p-6 space-y-4">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-48 w-full" />
            </div>
            <div className="corporate-card p-6 space-y-4">
              <Skeleton className="h-6 w-36" />
              <div className="space-y-3">
                {[1, 2, 3].map((k) => (
                  <Skeleton key={k} className="h-12 w-full" />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {type === "table" && (
        <div className="corporate-card p-6 space-y-4">
          <div className="flex justify-between items-center pb-4 border-b border-slate-200">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-9 w-32 rounded-lg" />
          </div>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((row) => (
              <Skeleton key={row} className="h-10 w-full" />
            ))}
          </div>
        </div>
      )}

      {type === "detail" && (
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <div className="corporate-card p-6 space-y-4">
              <Skeleton className="h-7 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-32 w-full" />
            </div>
          </div>
          <div className="space-y-6">
            <div className="corporate-card p-6 space-y-4">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-20 w-full" />
            </div>
          </div>
        </div>
      )}

      {type === "default" && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: cardsCount }).map((_, i) => (
            <div key={i} className="corporate-card p-6 space-y-4">
              <div className="flex items-center gap-3">
                <Skeleton className="h-12 w-12 rounded-lg" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
              <Skeleton className="h-20 w-full" />
              <div className="flex justify-between items-center pt-2">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-8 w-24 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
