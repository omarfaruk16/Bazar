import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <p className="text-5xl font-extrabold text-primary">404</p>
      <p className="mt-2 font-semibold text-ink">Page not found</p>
      <p className="mt-1 text-sm text-muted">The page you're looking for doesn't exist.</p>
      <Link href="/" className="btn-primary mt-6">Back to home</Link>
    </main>
  );
}
