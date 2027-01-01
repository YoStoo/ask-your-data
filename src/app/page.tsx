import Link from "next/link";
import { AskApp } from "@/components/AskApp";
import { Footer } from "@/components/Footer";
import { AS_OF_DATE } from "@/lib/schema";

export default function Home() {
  return (
    <div className="flex min-h-full flex-col bg-[#f4f1ea] text-[#1c2430]">
      <header className="border-b border-[#e4ddd0] bg-[#f7f3eb]">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#1f6f6a]">Sample store</p>
            <h1 className="text-2xl font-semibold tracking-tight">Ask Your Data</h1>
          </div>
          <Link href="/about" className="text-sm font-medium text-[#1d4f4c] hover:underline">
            About
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <p className="mb-6 max-w-2xl text-base leading-7 text-[#4d473f]">
          Type a plain English question about orders, customers, products, stock, or shipments. The app writes SQL,
          runs it on a read-only sample store, and shows the answer with a chart.
        </p>
        <p className="mb-6 text-sm text-[#6b645a]">Data snapshot: {AS_OF_DATE}. Last quarter means Q4 2026.</p>
        <AskApp />
      </main>
      <Footer />
    </div>
  );
}
