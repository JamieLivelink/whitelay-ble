"use client";

import { Fragment, useEffect, useState } from "react";
import { CATEGORIES, CATEGORY_INFO } from "@/lib/categories";
import { MAX_DAY_SCORE } from "@/lib/game";
import { contest } from "@/contest.config";
import type { LeaderboardEntry } from "@/types";

// Hover text for a day tile, e.g. "Day 3 — Character 80 · Platform 100 · Game –"
function dayTooltip(
  day: number,
  clues: LeaderboardEntry["dailyBreakdown"][number],
): string {
  const parts = CATEGORIES.map(
    (c) => `${CATEGORY_INFO[c].label} ${clues[c] ?? "–"}`,
  );
  return `Day ${day} — ${parts.join(" · ")}`;
}

function ordinal(n: number): string {
  const suffix =
    n % 100 >= 11 && n % 100 <= 13
      ? "TH"
      : (({ 1: "ST", 2: "ND", 3: "RD" } as Record<number, string>)[n % 10] ??
        "TH");
  return `${n}${suffix}`;
}

// Arcade podium colours for the top three
const RANK_COLOURS = ["text-gold", "text-[#c8d0f0]", "text-[#e8965a]"];

export default function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/leaderboard")
      .then((r) => (r.ok ? r.json() : []))
      .catch(() => [])
      .then((data) => {
        setEntries(data);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="mt-12 text-center font-display text-xs text-frame-dim animate-blink">
        NOW LOADING…
      </div>
    );
  }

  const toggle = (username: string) =>
    setExpanded(expanded === username ? null : username);

  return (
    <div className="pixel-window w-full p-4 sm:p-6">
      <table className="w-full">
        <thead>
          <tr className="font-display text-[9px] uppercase text-frame-dim text-left">
            <th className="pb-3 w-14">Rank</th>
            <th className="pb-3">Name</th>
            <th className="pb-3 text-right hidden sm:table-cell">Days</th>
            <th className="pb-3 text-right">Score</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry, i) => (
            <Fragment key={entry.username}>
              <tr
                onClick={() => toggle(entry.username)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggle(entry.username);
                  }
                }}
                tabIndex={0}
                aria-expanded={expanded === entry.username}
                className="cursor-pointer border-t-2 border-dashed border-frame-dim/30 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-gold"
              >
                <td
                  className={`py-3 font-display text-[10px] ${RANK_COLOURS[i] ?? "text-frame-dim"}`}
                >
                  {ordinal(i + 1)}
                </td>
                <td className="py-3 text-lg">
                  <span className={RANK_COLOURS[i] ?? ""}>
                    {entry.username}
                  </span>
                  {entry.isCheater && (
                    <span
                      title={contest.decoyTrap.badgeTooltip}
                      className="ml-2 align-middle text-sm bg-bad-dark border-2 border-bad/70 text-bad px-1.5"
                    >
                      {contest.decoyTrap.badge}
                    </span>
                  )}
                </td>
                <td className="py-3 text-right text-frame-dim hidden sm:table-cell">
                  {entry.daysPlayed}
                </td>
                <td
                  className={`py-3 text-right font-display text-xs ${RANK_COLOURS[i] ?? ""}`}
                >
                  {String(entry.totalScore).padStart(4, "0")}
                </td>
              </tr>
              {expanded === entry.username && (
                <tr>
                  <td colSpan={4} className="pb-4">
                    <div className="pixel-inset p-3">
                      <div className="flex flex-wrap gap-1">
                        {entry.dailyScores.map((score, day) => (
                          <div
                            key={day}
                            title={dayTooltip(
                              day + 1,
                              entry.dailyBreakdown[day],
                            )}
                            className={`w-10 h-8 border-2 text-sm flex items-center justify-center ${
                              score === 0
                                ? "border-black bg-night text-frame-dim/50"
                                : score >= MAX_DAY_SCORE * 0.8
                                  ? "border-good bg-good-dark text-white"
                                  : score >= MAX_DAY_SCORE * 0.4
                                    ? "border-gold-dark bg-[#4a3a08] text-gold"
                                    : "border-bad/70 bg-bad-dark text-bad"
                            }`}
                          >
                            {score || "—"}
                          </div>
                        ))}
                      </div>
                      <p className="text-sm text-frame-dim mt-2">
                        Days 1–{entry.dailyScores.length}, out of {MAX_DAY_SCORE}{" "}
                        each.
                        {CATEGORIES.length > 1 &&
                          " Hover a day for the per-clue scores."}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
      {entries.length === 0 && (
        <p className="text-center text-frame-dim py-6">No scores yet.</p>
      )}
    </div>
  );
}
