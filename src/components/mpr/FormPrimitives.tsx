"use client";

import React from "react";
import { CheckCircle2, AlertTriangle } from "lucide-react";

interface NumInputProps {
  value: number;
  onChange: (val: number) => void;
  disabled?: boolean;
  integer?: boolean;
  ariaLabel?: string;
  className?: string;
}

export function NumInput({
  value,
  onChange,
  disabled = false,
  integer = false,
  ariaLabel,
  className = "",
}: NumInputProps) {
  return (
    <input
      type="number"
      min={0}
      step={integer ? "1" : "0.01"}
      disabled={disabled}
      aria-label={ariaLabel}
      value={Number.isFinite(value) ? value : 0}
      onChange={(e) => {
        const raw = e.target.value;
        if (raw === "") {
          onChange(0);
          return;
        }
        const parsed = integer ? parseInt(raw, 10) : parseFloat(raw);
        if (!Number.isNaN(parsed) && parsed >= 0) {
          onChange(parsed);
        }
      }}
      className={`mpr-input ${disabled ? "opacity-65 cursor-not-allowed bg-slate-100" : ""} ${className}`}
    />
  );
}

export function formatMoney(val: number): string {
  return val.toFixed(2);
}

export function formatPercent(val: number | null): string {
  if (val === null) return "—";
  return `${val.toFixed(2)}%`;
}

export function SectionBanner({
  id,
  code,
  title,
  subtitle,
}: {
  id: string;
  code?: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div
      id={id}
      className="bg-maroon-800 text-white px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 scroll-mt-24"
    >
      <div className="flex items-center gap-2">
        {code && (
          <span className="inline-flex items-center justify-center rounded bg-white text-maroon-900 font-bold text-xs px-2 py-0.5">
            {code}
          </span>
        )}
        <h3 className="text-sm font-bold tracking-wide">{title}</h3>
      </div>
      {subtitle && <span className="text-xs text-maroon-100">{subtitle}</span>}
    </div>
  );
}

export function ReconcileBadge({
  label,
  actual,
  expected,
}: {
  label: string;
  actual: number;
  expected: number;
}) {
  const match = actual === expected;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-semibold ${
        match
          ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
          : "bg-red-50 text-red-700 border border-red-200"
      }`}
    >
      {match ? (
        <CheckCircle2 className="h-3.5 w-3.5" />
      ) : (
        <AlertTriangle className="h-3.5 w-3.5" />
      )}
      {label}: {actual} / {expected}
    </span>
  );
}
