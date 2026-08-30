"use client";

type ApplicationErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ApplicationError({ error, reset }: ApplicationErrorProps) {
  void error;

  return (
    <main>
      <h1>Došlo k neočekávané chybě.</h1>
      <p>Zkuste stránku obnovit. Technické podrobnosti nejsou veřejně zobrazeny.</p>
      <button type="button" onClick={reset}>
        Zkusit znovu
      </button>
    </main>
  );
}
