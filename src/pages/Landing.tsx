import { MarketingPage } from "@/marketing/MarketingPage";
import { PAGES } from "@/marketing/pages";

export default function Landing() {
  return <MarketingPage page={PAGES[0]} />;
}
