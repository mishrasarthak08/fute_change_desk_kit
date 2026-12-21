import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Project Change Desk",
  description: "Review AI-detected changes between project brief versions.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
