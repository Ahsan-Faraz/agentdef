import { Guardrails } from "@/components/landing/guardrails";
import { Hero } from "@/components/landing/hero";
import { RedTeam } from "@/components/landing/red-team";
import { Story } from "@/components/landing/story";
import { Surfaces } from "@/components/landing/surfaces";

export default function LandingPage() {
  return (
    <>
      <Hero />
      <Story />
      <Surfaces />
      <RedTeam />
      <Guardrails />
    </>
  );
}
