import { describe, expect, it } from "vitest";
import {
  assessScope,
  daysLabel,
  daysSince,
  needsOwnFollowUp,
  summaryFromAnswers,
  type ScopeSummary,
} from "./scope";

const summary = (own: string, effect: string): ScopeSummary => ({
  project: "Asystent do obsługi zgłoszeń w zespole operacji.",
  own,
  effect,
  lesson: "Za późno zaczęliśmy mierzyć użycie.",
});

describe("assessScope", () => {
  it("invites when own work and its effect are shown", () => {
    const result = assessScope({
      answer: "",
      summary: summary(
        "Wprowadziłam zmianę w obsłudze zgłoszeń.",
        "Zespół korzysta z niej od marca, sprawdzałam co tydzień, jak ludzie z niej korzystają.",
      ),
    });
    expect(result.group).toBe("invite");
    expect(result.source).toBe("conversation");
    expect(result.quotes.length).toBeGreaterThan(0);
  });

  it("asks when the effect is uncertain", () => {
    const result = assessScope({
      answer: "",
      summary: summary(
        "Przygotowałem opis możliwych zastosowań i prezentację dla zespołu.",
        "Nie wiem, czy zespół z tego korzysta.",
      ),
    });
    expect(result.group).toBe("ask");
    expect(result.followUps).toEqual([
      "Czy rozwiązanie było używane albo sprawdzone? Przez kogo i jak?",
    ]);
  });

  it("marks work limited to a demo without use as mismatch", () => {
    const result = assessScope({
      answer: "",
      summary: summary(
        "Zrobiłam demonstrację rozwiązania na własnych danych.",
        "Nie zostało włączone do pracy zespołu.",
      ),
    });
    expect(result.group).toBe("mismatch");
  });

  it("keeps a supporting role in a real project in ask, not mismatch", () => {
    const result = assessScope({
      answer: "",
      summary: summary(
        "Koordynowałem harmonogram spotkań zespołu i zbierałem pomysły.",
        "Decyzję o wdrożeniu podejmował sponsor.",
      ),
    });
    expect(result.group).toBe("ask");
  });

  it("assesses a form answer without a conversation and says so", () => {
    const generic = assessScope({
      answer:
        "Łączę praktyczną znajomość rozwiązań AI z pracą zespołową. Uczestniczyłem w przygotowaniu i doskonaleniu rozwiązania.",
    });
    expect(generic.group).toBe("ask");
    expect(generic.source).toBe("form");
    expect(generic.reason).toMatch(/^Bez rozmowy z AI/);
    expect(generic.followUps).toHaveLength(2);
    const strong = assessScope({
      answer:
        "Zmieniłem jeden krok obsługi zgłoszeń. Sprawdziliśmy czas pracy przed zmianą i po niej.",
    });
    expect(strong.group).toBe("invite");
  });
});

describe("conversation helpers", () => {
  it("asks the follow-up only without first-person own work", () => {
    expect(needsOwnFollowUp("Zespół zrobił wdrożenie, ja pomagałem.")).toBe(true);
    expect(needsOwnFollowUp("Sama napisałam integrację z systemem zgłoszeń.")).toBe(false);
  });

  it("builds the summary from the candidate's own answers", () => {
    const result = summaryFromAnswers([
      { id: "project", question: "", answer: " Projekt A " },
      { id: "own", question: "", answer: "Pomagałem." },
      { id: "ownFollowUp", question: "", answer: "Napisałem testy." },
      { id: "effect", question: "", answer: "Używa go 10 osób." },
      { id: "lesson", question: "", answer: "Mniej spotkań." },
    ]);
    expect(result).toEqual({
      project: "Projekt A",
      own: "Pomagałem. Napisałem testy.",
      effect: "Używa go 10 osób.",
      lesson: "Mniej spotkań.",
    });
  });

  it("counts whole days since submission", () => {
    const now = new Date("2026-12-01T12:00:00.000Z");
    expect(daysSince("2026-12-01T08:00:00.000Z", now)).toBe(0);
    expect(daysSince("2026-11-22T09:00:00.000Z", now)).toBe(9);
    expect(daysSince("2026-12-02T09:00:00.000Z", now)).toBe(0);
    expect(daysLabel(1)).toBe("Zgłoszenie sprzed 1 dnia");
    expect(daysLabel(9)).toBe("Zgłoszenie sprzed 9 dni");
  });
});
