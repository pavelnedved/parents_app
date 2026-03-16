import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "起名 · Chinese Name Finder",
  description: "Find the perfect Chinese name for your baby",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh">
      <body className="min-h-screen">
        <header className="border-b border-[var(--border)] py-4 px-6">
          <div className="max-w-3xl mx-auto flex items-center gap-3">
            <span className="text-3xl">起名</span>
            <div>
              <p className="text-sm text-[var(--muted)] leading-tight">Chinese Baby Name Finder</p>
            </div>
          </div>
        </header>
        <main className="max-w-3xl mx-auto px-6 py-10">
          {children}
        </main>
      </body>
    </html>
  );
}
