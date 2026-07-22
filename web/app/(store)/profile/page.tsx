import type { Metadata } from "next";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import { BagIcon, TagIcon, UserIcon, BellIcon, ChevronRight } from "@/components/icons";

export const metadata: Metadata = { title: "Profile" };

const rows = [
  { href: "/wallet", label: "My wallet & income", Icon: TagIcon },
  { href: "/wallet", label: "Refer & earn", Icon: UserIcon },
  { href: "/orders", label: "My orders", Icon: BagIcon },
  { href: "/offers", label: "Offers & coupons", Icon: TagIcon },
  { href: "#", label: "Delivery addresses", Icon: UserIcon },
  { href: "#", label: "Notifications", Icon: BellIcon },
];

export default function ProfilePage() {
  return (
    <main>
      <PageHeader title="Profile" />

      <div className="mx-4 mt-4 flex items-center gap-4 rounded-2xl bg-white p-4 shadow-card md:mx-0">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/15 text-lg font-bold text-primary">A</div>
        <div>
          <p className="font-bold text-ink">Alex</p>
          <p className="text-sm text-muted">Guest account</p>
        </div>
        <Link href="/admin" className="ml-auto chip bg-primary/10 text-primary">Admin</Link>
      </div>

      <div className="mx-4 mt-4 divide-y divide-black/5 overflow-hidden rounded-2xl bg-white shadow-card md:mx-0">
        {rows.map(({ href, label, Icon }) => (
          <Link key={label} href={href} className="flex items-center gap-3 p-4">
            <Icon width={20} height={20} className="text-primary" />
            <span className="text-sm font-medium text-ink">{label}</span>
            <ChevronRight width={18} height={18} className="ml-auto text-faint" />
          </Link>
        ))}
      </div>
      <div className="h-6" />
    </main>
  );
}
