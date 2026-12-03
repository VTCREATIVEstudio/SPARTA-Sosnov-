import { PublicShell } from "@/components/layout/public-shell";
import { PUBLIC_NAVIGATION } from "@/components/layout/public-shell-config";
import { ActionLink } from "@/components/ui/action";
import { Container, Section, Stack } from "@/components/ui/layout-primitives";

export default function MatchNotFound() {
  return (
    <PublicShell brandHref="/" navigation={PUBLIC_NAVIGATION}>
      <Section>
        <Container>
          <Stack gap="6">
            <p>SPARTA Sosnová · Zápasy</p>
            <h1>Zápas nebyl nalezen.</h1>
            <p>Požadovaný zápas není v klubovém rozpisu dostupný.</p>
            <div>
              <ActionLink href="/zapasy">Zpět na zápasy</ActionLink>
            </div>
          </Stack>
        </Container>
      </Section>
    </PublicShell>
  );
}
