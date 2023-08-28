"use client";

import { } from "../motion";
import type { ReactNode } from "react";

export function MotionProviders({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="never">{children}</MotionConfig>;

}
