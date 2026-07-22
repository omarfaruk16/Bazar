import Link from "next/link";
import { ChevronRight } from "./icons";

export default function PageHeader({
  title,
  subtitle,
  back = "/",
}: {
  title: string;
  subtitle?: string;
  back?: string;
}) {
  return (
    <div className="flex items-center gap-3 px-4 pt-4 md:px-0 md:pt-6">
      <Link
        href={back}
        aria-label="Back"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white shadow-card md:hidden"
      >
        <ChevronRight width={18} height={18} className="rotate-180 text-ink" />
      </Link>
      <div>
        <h1 className="text-xl font-extrabold text-ink">{title}</h1>
        {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
      </div>
    </div>
  );
}
