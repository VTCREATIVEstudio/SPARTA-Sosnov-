import { PublicShell } from "@/components/layout/public-shell";
import { PUBLIC_NAVIGATION } from "@/components/layout/public-shell-config";
import { ActionLink } from "@/components/ui/action";
import { Container, Section, Stack } from "@/components/ui/layout-primitives";

export default function NotFound() {
  return (
    <PublicShell brandHref="/" navigation={PUBLIC_NAVIGATION}>
      <Section>
        <Container>
          <Stack gap="6">
            <h1>Stránka nebyla nalezena.</h1>
            <p>Požadovaná veřejná stránka neexistuje nebo zatím není dostupná.</p>
            <div>
              <ActionLink href="/">Zpět na hlavní stránku</ActionLink>
            </div>
          </Stack>
        </Container>
      </Section>
    </PublicShell>
  );
}
