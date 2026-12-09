"use client";

import { useEffect, useState } from "react";
import { contest } from "@/contest.config";

interface Props {
  practice: boolean; // on the practice day the player is warned but not flagged
  onDismiss: () => void;
}

export default function CheaterToast({ practice, onDismiss }: Props) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => {
      setVisible(false);
      setTimeout(onDismiss, 300);
    }, 5000);
    return () => clearTimeout(t);
  }, [onDismiss]);

  return (
    <div
      role="alert"
      className={`pixel-window fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-sm px-5 py-4 transition-opacity duration-300 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <p className="pixel-title text-gold text-[11px]">{contest.decoyTrap.title}</p>
      <p className="mt-3 text-base leading-snug">
        {practice ? contest.decoyTrap.practiceMessage : contest.decoyTrap.message}
      </p>
      <button
        onClick={() => {
          setVisible(false);
          setTimeout(onDismiss, 300);
        }}
        className="mt-3 ml-auto block font-display text-[9px] uppercase text-frame-dim hover:text-frame"
      >
        <span className="animate-blink" aria-hidden>
          ▼{" "}
        </span>
        Dismiss
      </button>
    </div>
  );
}
