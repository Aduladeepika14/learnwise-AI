import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "LearnWise AI", description: "AI-powered learning and assessment platform" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
