import DesktopNav from "@/components/DesktopNav";
import BottomNav from "@/components/BottomNav";
import CartBar from "@/components/CartBar";

export default function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <DesktopNav />
      <div className="mx-auto max-w-app pb-28 md:max-w-6xl md:px-6 md:pb-12 md:pt-4">
        {children}
      </div>
      <CartBar />
      <BottomNav />
    </>
  );
}
