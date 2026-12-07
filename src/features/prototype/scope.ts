/**
 * Scripted "Mój zakres" conversation and transparent grouping rules.
 * This is a prepared simulation: no model is called. Rules mirror the participant's
 * step-0 rubric and are not evidence of assessment accuracy.
 */

export type ScopeQuestionId = "project" | "own" | "ownFollowUp" | "effect" | "lesson";
export type ScopeAnswer = { id: ScopeQuestionId; question: string; answer: string };
export type ScopeSummary = { project: string; own: string; effect: string; lesson: string };
export type ScopeGroup = "invite" | "ask" | "mismatch";

export const SCOPE_INTRO =
  "Zadam Ci 3–5 pytań o projekt z Twojej aplikacji. Nie ma limitu czasu, możesz dopytać i poprawić odpowiedź. Na końcu pokażę Ci podsumowanie. Zobaczysz je przed wysłaniem, a potem przeczyta je rekruter.";

export const scopeQuestions: Record<ScopeQuestionId, { question: string; explanation: string }> = {
  project: {
    question: "Którego projektu z Twojej aplikacji dotyczy rozmowa i jaki problem rozwiązywał?",
    explanation:
      "Wybierz jeden projekt, o którym piszesz w aplikacji. Wystarczy jedno lub dwa zdania: czego dotyczył i komu miał pomóc.",
  },
  own: {
    question: "Która część tej pracy była Twoja? Co w tym czasie robił zespół lub inne osoby?",
    explanation:
      "Rekruter chce odróżnić Twoją pracę od pracy zespołu. Napisz, co zrobiła Twoja osoba, np. kod, zmianę procesu albo decyzję, i co zrobili inni.",
  },
  ownFollowUp: {
    question:
      "Podaj jeden konkretny element, który był w całości Twoją pracą, np. kod, zmiana procesu albo decyzja.",
    explanation:
      "Chodzi o jedną rzecz, za którą odpowiadała tylko Twoja osoba. Może być mała, ważne, żeby była Twoja.",
  },
  effect: {
    question:
      "Czy rozwiązanie było używane, utrzymywane albo sprawdzone? Kto z niego korzysta i skąd o tym wiesz?",
    explanation:
      "Napisz, co stało się po Twojej pracy: czy ktoś z niej korzysta, czy była utrzymywana, testowana albo mierzona. Jeśli nie wiesz, napisz to wprost.",
  },
  lesson: {
    question: "Co nie wyszło albo czego ten projekt Cię nauczył?",
    explanation: "Jedno zdanie wystarczy. To pomaga rekruterowi przygotować się do rozmowy.",
  },
};

export const scopeOrder: ScopeQuestionId[] = ["project", "own", "effect", "lesson"];

const words = (text: string) =>
  text
    .toLocaleLowerCase("pl")
    .split(/[^\p{L}]+/u)
    .filter(Boolean);
const hasStem = (text: string, stems: string[]) =>
  words(text).some((word) => stems.some((stem) => word.startsWith(stem)));
const hasWord = (text: string, list: string[]) => words(text).some((word) => list.includes(word));

const OWN_STEMS = [
  "zrobił",
  "przygotował",
  "napisał",
  "odpowiadał",
  "wdrożył",
  "zaprojektował",
  "zbudował",
  "prowadził",
  "poprowadził",
  "utrzymywał",
  "wprowadził",
  "zmienił",
  "stworzył",
  "zautomatyzował",
  "samodzieln",
  "uzgadniał",
  "zarządzał",
];
const OWN_WORDS = ["sam", "sama", "mój", "moja", "moje", "mojej", "moim", "moją", "mojego"];
const EFFECT_STEMS = [
  "używa",
  "używ",
  "korzyst",
  "utrzym",
  "sprawdz",
  "sprawdził",
  "test",
  "ewaluac",
  "mierz",
  "zmierz",
  "pomiar",
  "adopc",
  "produkc",
  "porówn",
  "skróci",
  "spadł",
  "wzrósł",
];
const LIMITED_STEMS = ["demo", "demonstrac", "prezentac", "warsztat", "rekomendac", "przegląd"];
const NON_USE =
  /\bnie\s+(?:zostało|został|została|zostały|trafił\w*|był\w*\s+używan\w*|używa\w*|wdroż\w*|wdrożon\w*|włączon\w*|sprawdzal\w*|sprawdzil\w*|weszł\w*)|\bnikt\s+(?:nie\s+)?(?:korzysta|używa)|decyzj\w*\s+(?:podjął|podjęła|podejmował\w*|należał\w*)/iu;

/** First-person past forms (…łem / …łam) of own-work verbs, "samodzielnie" or possessives. */
export const hasOwnWork = (text: string) =>
  words(text).some(
    (word) =>
      (OWN_STEMS.some((stem) => word.startsWith(stem)) && /(?:łem|łam)$/u.test(word)) ||
      word.startsWith("samodzieln"),
  ) || hasWord(text, OWN_WORDS);
const UNCERTAIN = /\bnie\s+(?:wiem|jestem\s+pewn\w*|mam\s+pewno\w*)/iu;
export const hasEffect = (text: string) =>
  hasStem(text, EFFECT_STEMS) && !NON_USE.test(text) && !UNCERTAIN.test(text);
export const isLimitedWithoutUse = (text: string) =>
  hasStem(text, LIMITED_STEMS) && NON_USE.test(text);

/** True when the own-work answer needs the single conditional follow-up. */
export function needsOwnFollowUp(answer: string) {
  return !hasOwnWork(answer);
}

export function summaryFromAnswers(answers: ScopeAnswer[]): ScopeSummary {
  const text = (id: ScopeQuestionId) => answers.find((a) => a.id === id)?.answer.trim() ?? "";
  return {
    project: text("project"),
    own: [text("own"), text("ownFollowUp")].filter(Boolean).join(" "),
    effect: text("effect"),
    lesson: text("lesson"),
  };
}

export const summaryLabels: Record<keyof ScopeSummary, string> = {
  project: "Projekt",
  own: "Moja część pracy",
  effect: "Czy to działa",
  lesson: "Wnioski",
};

const sentences = (text: string) =>
  text
    .split(/(?<=[.!?])\s+/u)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

export type ScopeAssessment = {
  group: ScopeGroup;
  reason: string;
  source: "conversation" | "form";
  quotes: string[];
  followUps: string[];
};

export const groupLabels: Record<ScopeGroup, string> = {
  invite: "Zaproś na rozmowę",
  ask: "Dopytaj",
  mismatch: "Mało zbieżne z rolą",
};
export const groupDescriptions: Record<ScopeGroup, string> = {
  invite: "Opis pokazuje własną pracę, która pasuje do roli, i jej efekt.",
  ask: "AI ma pytania, o które warto dopytać.",
  mismatch: "Praca nie wyszła poza demo, prezentację, warsztaty albo rekomendację.",
};

/** Assess an approved scope summary or, without a conversation, the submitted answer. */
export function assessScope(input: { summary?: ScopeSummary; answer: string }): ScopeAssessment {
  const source = input.summary ? "conversation" : "form";
  const own = input.summary ? input.summary.own : input.answer;
  const effect = input.summary ? input.summary.effect : input.answer;
  const all = input.summary
    ? [input.summary.project, input.summary.own, input.summary.effect].join(" ")
    : input.answer;
  const quotes = sentences(all)
    .filter(
      (s) =>
        hasOwnWork(s) || hasStem(s, EFFECT_STEMS) || hasStem(s, LIMITED_STEMS) || NON_USE.test(s),
    )
    .slice(0, 3);
  const prefix =
    source === "form" ? "Bez rozmowy z AI, na podstawie odpowiedzi z formularza. " : "";
  if (isLimitedWithoutUse(all))
    return {
      group: "mismatch",
      source,
      quotes,
      followUps: [],
      reason: `${prefix}Praca nie wyszła poza demo, prezentację, warsztaty albo rekomendację, a opis mówi, że nie trafiła do użycia.`,
    };
  const ownOk = hasOwnWork(own);
  const effectOk = hasEffect(effect);
  if (ownOk && effectOk)
    return {
      group: "invite",
      source,
      quotes,
      followUps: [],
      reason: `${prefix}Opis pokazuje własną pracę i jej efekt: rozwiązanie było używane, utrzymywane albo sprawdzone.`,
    };
  const followUps = [
    ...(ownOk ? [] : ["Którą część projektu ta osoba wykonała samodzielnie?"]),
    ...(effectOk ? [] : ["Czy rozwiązanie było używane albo sprawdzone? Przez kogo i jak?"]),
  ];
  const missing =
    !ownOk && !effectOk
      ? "własnej pracy ani jej efektu"
      : !ownOk
        ? "własnej pracy"
        : "efektu: czy rozwiązanie było używane, utrzymywane albo sprawdzone";
  return {
    group: "ask",
    source,
    quotes,
    followUps,
    reason: `${prefix}Opis nie pokazuje jasno ${missing}.`,
  };
}

/** Whole days between the first event and now (never negative). */
export function daysSince(iso: string, now = new Date()) {
  return Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000));
}
export function daysLabel(days: number) {
  if (days === 0) return "Zgłoszenie z dzisiaj";
  if (days === 1) return "Zgłoszenie sprzed 1 dnia";
  return `Zgłoszenie sprzed ${days} dni`;
}
