import { Component, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

function openAfterReload(hash: string) {
  window.location.hash = hash;
  window.location.reload();
}

/** Last-resort screen. It stays outside the router and store, because either may have failed. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { code: string | null }> {
  state = { code: null };

  static getDerivedStateFromError(error: unknown) {
    // Only the error type: messages may contain text entered by the user.
    const name = error instanceof Error ? error.name : "UnknownError";
    return { code: `${name} · ${new Date().toISOString().slice(0, 16)}Z` };
  }

  render() {
    if (this.state.code === null) return this.props.children;
    return (
      <main className="prototype-section" role="alert">
        <h1>Coś poszło nie tak</h1>
        <p className="mt-5 max-w-2xl">
          Nie udało się wyświetlić tego ekranu. Zapisane dane zostają w tej przeglądarce. Odśwież
          stronę, a jeśli to nie pomoże, otwórz ustawienia: wyeksportujesz tam dane albo zresetujesz
          scenariusz.
        </p>
        <div className="my-6 flex flex-wrap gap-3">
          <Button onClick={() => window.location.reload()}>Odśwież stronę</Button>
          <Button variant="outline" onClick={() => openAfterReload("#/")}>
            Wróć na stronę główną
          </Button>
          <Button variant="outline" onClick={() => openAfterReload("#/app/settings")}>
            Otwórz ustawienia danych
          </Button>
        </div>
        <p className="record-caption">Kod do zgłoszenia: {this.state.code}</p>
      </main>
    );
  }
}
