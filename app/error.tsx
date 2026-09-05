"use client";

import { PublicShell } from "@/components/layout/public-shell";
import { PUBLIC_NAVIGATION } from "@/components/layout/public-shell-config";
import { Button } from "@/components/ui/action";
import { Container, Section, Stack } from "@/components/ui/layout-primitives";

type ApplicationErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ApplicationError({ error, reset }: ApplicationErrorProps) {
  void error;

  return (
    <PublicShell brandHref="/" navigation={PUBLIC_NAVIGATION}>
      <Section>
        <Container>
          <Stack gap="6">
            <h1>Obsah se nepodařilo načíst.</h1>
            <p>Zkuste stránku znovu. Technické podrobnosti nejsou veřejně zobrazeny.</p>
            <div>
              <Button onClick={reset}>Zkusit znovu</Button>
            </div>
          </Stack>
        </Container>
      </Section>
    </PublicShell>
  );
}
