"use client";
import { useEffect, useState, type ReactNode } from "react";

/**
 * Pages are prerendered, so a build made before `date` keeps the content until
 * the next deploy. This removes it in the browser once `date` (yyyy-mm-dd) has
 * arrived, so a visitor never reads about a departure that has already left.
 */
export default function HideAfterDate({ date, children }: { date: string; children: ReactNode }) {
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    setExpired(new Date().toISOString().slice(0, 10) >= date);
  }, [date]);
  return expired ? null : <>{children}</>;
}
