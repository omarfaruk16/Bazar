import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import { BagIcon } from "@/components/icons";

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage() {
  return (
    <main>
      <PageHeader title="Your orders" />
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-card">
          <BagIcon width={32} height={32} className="text-muted" />
        </div>
        <p className="mt-4 font-semibold text-ink">No orders yet</p>
        <p className="mt-1 text-sm text-muted">
          Orders you place will appear here with live tracking.
        </p>
        <Link href="/" className="btn-primary mt-6">Browse products</Link>
      </div>
    </main>
  );
}
