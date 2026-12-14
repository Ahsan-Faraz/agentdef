import { Footer } from "@/components/landing/footer";
import { Navbar } from "@/components/landing/navbar";
import { SmoothScroll } from "@/components/landing/smooth";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SmoothScroll />
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
