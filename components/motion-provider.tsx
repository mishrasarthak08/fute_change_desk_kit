"use client";

// reducedMotion="user": when the OS asks for reduced motion, motion skips movement and
// keeps only opacity changes. CSS animations are switched off in app/globals.css.
import { MotionConfig } from "motion/react";

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
