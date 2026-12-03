"use client";

import { ActionLink, Button } from "@/components/ui/action";

import "./globals.css";
import styles from "./global-error.module.css";

type GlobalErrorProps = Readonly<{
  error: Error & { digest?: string };
  retry: () => void;
}>;

export default function GlobalError({ error, retry }: GlobalErrorProps) {
  void error;

  return (
    <html lang="cs">
      <head>
        <title>Obsah se nepodařilo načíst | SPARTA Sosnová</title>
        <meta name="robots" content="noindex" />
      </head>
      <body>
        <main className={styles.page} id="main-content">
          <section aria-labelledby="global-error-title" className={styles.content}>
            <p className={styles.brand}>SPARTA SOSNOVÁ</p>
            <h1 id="global-error-title">Obsah se nepodařilo načíst.</h1>
            <p className={styles.message}>
              Stránku se nepodařilo zobrazit. Zkuste to znovu nebo přejděte na hlavní stránku.
            </p>
            <div className={styles.actions}>
              <Button onClick={retry}>Zkusit znovu</Button>
              <ActionLink href="/" variant="secondary">
                Na hlavní stránku
              </ActionLink>
            </div>
          </section>
        </main>
      </body>
    </html>
  );
}
