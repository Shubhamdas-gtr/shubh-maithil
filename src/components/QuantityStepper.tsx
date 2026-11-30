"use client";

import { Minus, Plus } from "lucide-react";

interface QuantityStepperProps {
  quantity: number;
  onIncrement: () => void;
  onDecrement: () => void;
  incrementDisabled?: boolean;
  decrementLabel?: string;
  incrementLabel?: string;
  className?: string;
}

export function QuantityStepper({
  quantity,
  onIncrement,
  onDecrement,
  incrementDisabled = false,
  decrementLabel = "Decrease quantity",
  incrementLabel = "Increase quantity",
  className = "",
}: QuantityStepperProps) {
  return (
    <div
      className={`inline-flex items-center justify-between gap-1 border border-[#19221f]/15 bg-[#fffdf8] p-1 ${className}`.trim()}
    >
      <button
        type="button"
        onClick={onDecrement}
        aria-label={decrementLabel}
        className="inline-flex h-11 w-11 items-center justify-center text-[#19221f] transition hover:bg-[#f3e6d4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b63725]/35"
      >
        <Minus aria-hidden="true" className="h-4 w-4" />
      </button>
      <span
        aria-live="polite"
        className="min-w-8 text-center font-viga text-sm text-[#19221f]"
      >
        {quantity}
      </span>
      <button
        type="button"
        onClick={onIncrement}
        disabled={incrementDisabled}
        aria-label={incrementLabel}
        className="inline-flex h-11 w-11 items-center justify-center text-[#19221f] transition hover:bg-[#f3e6d4] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b63725]/35"
      >
        <Plus aria-hidden="true" className="h-4 w-4" />
      </button>
    </div>
  );
}
