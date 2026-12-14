import { Hero } from "@/components/landing/hero";
import { Incident } from "@/components/landing/incident";
import { Threats } from "@/components/landing/threats";
import { Leash } from "@/components/landing/leash";
import { Proof } from "@/components/landing/proof";
import { Deploy } from "@/components/landing/deploy";

export default function LandingPage() {
  return (
    <>
      <Hero />
      <Incident />
      <Threats />
      <Leash />
      <Proof />
      <Deploy />
    </>
  );
}
