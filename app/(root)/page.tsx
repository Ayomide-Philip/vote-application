import {
  CTASection,
  FAQSection,
  GuaranteesSection,
  HeroSection,
  HowItWorksSection,
  ProblemSection,
} from "@/components/landing";

export default function Home() {
  return (
    <>
      <HeroSection />
      <ProblemSection />
      <HowItWorksSection />
      <GuaranteesSection />
      <FAQSection />
      <CTASection />
    </>
  );
}
