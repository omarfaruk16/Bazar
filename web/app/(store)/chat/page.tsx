import type { Metadata } from "next";
import PageHeader from "@/components/PageHeader";
import { ChatIcon } from "@/components/icons";

export const metadata: Metadata = { title: "Chat" };

export default function ChatPage() {
  return (
    <main>
      <PageHeader title="Chat support" />
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-card">
          <ChatIcon width={32} height={32} className="text-primary" />
        </div>
        <p className="mt-4 font-semibold text-ink">Live chat coming soon</p>
        <p className="mt-1 max-w-xs text-sm text-muted">
          You'll be able to chat with support and get help with your orders right here.
        </p>
      </div>
    </main>
  );
}
