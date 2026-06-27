import { SiteHeader } from "@/components/brand";
import { SiteFooter } from "@/components/site-footer";
import { Hero } from "@/components/landing/hero";
import { EntryCards } from "@/components/landing/entry-cards";
import { FeaturedBuilds } from "@/components/landing/featured-builds";
import { HowItWorks } from "@/components/landing/how-it-works";

export default function HomePage() {
  return (
    <>
      <SiteHeader active="home" />
      <main className="flex-1">
        <Hero />
        <EntryCards />
        <FeaturedBuilds />
        <HowItWorks />
      </main>
      <SiteFooter />
    </>
  );
}
