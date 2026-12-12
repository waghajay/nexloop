import { Hero } from "@/features/homepage/hero";
import { PromoStrip } from "@/features/homepage/promo-strip";
import { Programs } from "@/features/homepage/programs";
import { DomainsPanel } from "@/features/homepage/domains-panel";
import { Partnership } from "@/features/homepage/partnership";

export default function HomePage() {
  return (
    <>
      <Hero />
      <PromoStrip />
      <Programs />
      <DomainsPanel />
      <Partnership />
    </>
  );
}