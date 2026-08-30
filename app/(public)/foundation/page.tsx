import { FoundationStatus } from "@/components/foundation-status";

export default function FoundationPage() {
  return (
    <main>
      <h1>Technical foundation</h1>
      <p>
        Tato neutrální technická route ověřuje Next.js, routing, build a testovací
        infrastrukturu. Není to veřejná stránka klubu.
      </p>
      <FoundationStatus />
    </main>
  );
}
