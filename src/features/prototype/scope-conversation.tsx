import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { BackLink } from "@/components/back-link";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { currentPerson } from "./model";
import { usePrototype } from "./store";
import { NotFound } from "./shell";
import {
  SCOPE_INTRO,
  needsOwnFollowUp,
  scopeOrder,
  scopeQuestions,
  summaryFromAnswers,
  summaryLabels,
  type ScopeAnswer,
  type ScopeQuestionId,
  type ScopeSummary,
} from "./scope";
import { ScopeSummaryList } from "./scope-view";

type Stage = "offer" | "chat" | "summary" | "edit";

function nextQuestion(answers: ScopeAnswer[]): ScopeQuestionId | null {
  const answered = new Set(answers.map((a) => a.id));
  for (const id of scopeOrder) {
    if (!answered.has(id)) return id;
    if (
      id === "own" &&
      !answered.has("ownFollowUp") &&
      needsOwnFollowUp(answers.find((a) => a.id === "own")!.answer)
    )
      return "ownFollowUp";
  }
  return null;
}

export function ScopeConversation() {
  const { id } = useParams();
  const { state, run } = usePrototype();
  const person = currentPerson(state)!;
  const navigate = useNavigate();
  const application = state.applications.find((x) => x.id === id && x.candidateId === person.id);
  const [stage, setStage] = useState<Stage>("offer");
  const [answers, setAnswers] = useState<ScopeAnswer[]>([]);
  const [explained, setExplained] = useState<ScopeQuestionId[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [summary, setSummary] = useState<ScopeSummary | null>(null);
  const [editing, setEditing] = useState<ScopeSummary | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (stage === "chat") inputRef.current?.focus();
    else headingRef.current?.focus();
  }, [stage, answers.length, explained.length]);

  if (!application) return <NotFound />;
  const terminal = ["hired", "rejected", "withdrawn"].includes(application.stage);
  const backTo = `/app/aplikacje/${application.id}`;

  if (application.scope?.status === "approved" || terminal)
    return (
      <section className="pp-container application-page scope-page">
        <BackLink to={backTo}>Wróć do aplikacji</BackLink>
        <header className="application-header">
          <h1>Mój zakres</h1>
        </header>
        <div className="record-sheet scope-sheet">
          {application.scope?.status === "approved" ? (
            <>
              <h2>Podsumowanie zostało wysłane</h2>
              <p className="record-caption">Rekruter widzi je przy Twojej aplikacji.</p>
              <ScopeSummaryList summary={application.scope.summary} />
            </>
          ) : (
            <p>Proces tej aplikacji jest zakończony. Rozmowa nie jest już dostępna.</p>
          )}
        </div>
      </section>
    );

  const current = nextQuestion(answers);
  const answeredMain = answers.filter((a) => a.id !== "ownFollowUp").length;
  // The follow-up belongs to the question it clarifies, so it does not advance the counter.
  const step = Math.min(
    current === "ownFollowUp" ? answeredMain : answeredMain + 1,
    scopeOrder.length,
  );

  function answer(e: FormEvent) {
    e.preventDefault();
    if (!current) return;
    if (draft.trim().length < 3) {
      setError("Napisz krótką odpowiedź albo użyj „Nie rozumiem pytania”.");
      inputRef.current?.focus();
      return;
    }
    const next = [
      ...answers,
      { id: current, question: scopeQuestions[current].question, answer: draft.trim() },
    ];
    setAnswers(next);
    setDraft("");
    setError("");
    if (!nextQuestion(next)) {
      setSummary(summaryFromAnswers(next));
      setStage("summary");
    }
  }

  function correctLast() {
    const last = answers.at(-1);
    if (!last) return;
    setAnswers(answers.slice(0, -1));
    setDraft(last.answer);
    setError("");
    setStage("chat");
  }

  function approve() {
    if (!summary) return;
    if (run({ type: "scope_approve", applicationId: application!.id, answers, summary }))
      navigate(`${backTo}?zakres=1`);
  }

  return (
    <section className="pp-container application-page scope-page">
      <BackLink to={backTo}>Wróć do aplikacji</BackLink>
      <header className="application-header">
        <h1>Opowiedz o swojej pracy</h1>
        <p>
          {application.jobTitle} · aplikacja wysłana. Ta rozmowa jest opcjonalna i nie zmienia
          wysłanej odpowiedzi.
        </p>
      </header>

      {stage === "offer" && (
        <div className="record-sheet scope-sheet">
          <h2 ref={headingRef} tabIndex={-1}>
            Chcesz dopowiedzieć rekruterowi, co było Twoją pracą?
          </h2>
          <p>
            Krótka rozmowa pisemna, ok. 10 minut, bez limitu czasu. Na końcu zobaczysz podsumowanie,
            a potem przeczyta je rekruter.
          </p>
          <div className="record-actions">
            <Button onClick={() => setStage("chat")}>Tak, porozmawiajmy</Button>
            <Button
              variant="outline"
              onClick={() => {
                if (run({ type: "scope_decline", applicationId: application.id }))
                  navigate("/app/aplikacje?wyslano=1");
              }}
            >
              Nie, dziękuję
            </Button>
          </div>
          <p className="record-caption scope-simulation-note">
            Prototyp: pytania są przygotowane wcześniej. To nie jest rozmowa z prawdziwym modelem
            AI.
          </p>
        </div>
      )}

      {stage === "chat" && current && (
        <div className="record-sheet scope-sheet">
          <h2 className="sr-only">Rozmowa z AI</h2>
          <p className="scope-progress" aria-live="polite">
            Pytanie {step} z {scopeOrder.length}
            {current === "ownFollowUp" ? " · dopytanie" : ""}
          </p>
          <ol className="scope-log" aria-label="Przebieg rozmowy">
            <li className="scope-message" data-from="ai">
              {SCOPE_INTRO}
            </li>
            {answers.map((a) => (
              <MessagePair key={a.id} item={a} explained={explained.includes(a.id)} />
            ))}
            <li className="scope-message" data-from="ai">
              {scopeQuestions[current].question}
            </li>
            {explained.includes(current) && (
              <li className="scope-message" data-from="ai">
                {scopeQuestions[current].explanation}
              </li>
            )}
          </ol>
          <form className="scope-reply" onSubmit={answer} noValidate>
            <label className="field">
              <span>Twoja odpowiedź</span>
              <Textarea
                ref={inputRef}
                rows={4}
                maxLength={2000}
                value={draft}
                aria-invalid={error ? true : undefined}
                aria-describedby={
                  error ? "scope-reply-error scope-reply-privacy" : "scope-reply-privacy"
                }
                onChange={(e) => setDraft(e.target.value)}
              />
            </label>
            <p id="scope-reply-privacy" className="record-caption">
              Nie podawaj nazwisk, danych klientów ani poufnych informacji. To prototyp:
              zatwierdzone odpowiedzi zostają tylko w tej przeglądarce, do resetu w ustawieniach.
            </p>
            {error && (
              <p id="scope-reply-error" role="alert" className="error-message">
                {error}
              </p>
            )}
            <div className="record-actions">
              <Button type="submit">Wyślij odpowiedź</Button>
              <Button
                type="button"
                variant="ghost"
                disabled={explained.includes(current)}
                onClick={() => setExplained([...explained, current])}
              >
                Nie rozumiem pytania
              </Button>
              {answers.length > 0 && (
                <Button type="button" variant="outline" onClick={correctLast}>
                  Popraw ostatnią odpowiedź
                </Button>
              )}
            </div>
          </form>
        </div>
      )}

      {stage === "summary" && summary && (
        <div className="record-sheet scope-sheet">
          <h2 ref={headingRef} tabIndex={-1}>
            Mój zakres: podsumowanie Twojej pracy
          </h2>
          <p className="record-caption">
            Podsumowanie powstało z Twoich odpowiedzi. Sprawdź, czy zgadza się z Twoją pracą.
            Przeczyta je rekruter.
          </p>
          <ScopeSummaryList summary={summary} />
          <div className="record-actions">
            <Button onClick={approve} disabled={!summary.own.trim()}>
              Zgadza się, wyślij
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setEditing(summary);
                setStage("edit");
              }}
            >
              Chcę poprawić
            </Button>
            <Button variant="ghost" onClick={correctLast}>
              Wróć do rozmowy
            </Button>
          </div>
        </div>
      )}

      {stage === "edit" && editing && (
        <form
          className="record-sheet scope-sheet scope-edit"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!editing.own.trim()) {
              setError("Część „Moja część pracy” nie może być pusta.");
              return;
            }
            setError("");
            setSummary(editing);
            setStage("summary");
          }}
        >
          <h2 ref={headingRef} tabIndex={-1}>
            Popraw podsumowanie
          </h2>
          {(Object.keys(summaryLabels) as (keyof ScopeSummary)[]).map((key) => (
            <label className="field" key={key}>
              <span>{summaryLabels[key]}</span>
              <Textarea
                rows={3}
                maxLength={2000}
                value={editing[key]}
                aria-invalid={key === "own" && error ? true : undefined}
                onChange={(e) => setEditing({ ...editing, [key]: e.target.value })}
              />
            </label>
          ))}
          {error && (
            <p role="alert" className="error-message">
              {error}
            </p>
          )}
          <div className="record-actions">
            <Button type="submit">Zapisz poprawki</Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setError("");
                setStage("summary");
              }}
            >
              Anuluj
            </Button>
          </div>
        </form>
      )}

      <p className="application-help scope-footnote">
        Rozmowa nie jest zapisywana, dopóki nie zatwierdzisz podsumowania.{" "}
        <Link to={backTo} className="text-[var(--gui-link)] underline underline-offset-4">
          Wróć do niej później
        </Link>
        .
      </p>
    </section>
  );
}

function MessagePair({ item, explained }: { item: ScopeAnswer; explained: boolean }) {
  return (
    <>
      <li className="scope-message" data-from="ai">
        {item.question}
      </li>
      {explained && (
        <li className="scope-message" data-from="ai">
          {scopeQuestions[item.id].explanation}
        </li>
      )}
      <li className="scope-message" data-from="candidate">
        <span className="sr-only">Twoja odpowiedź: </span>
        {item.answer}
      </li>
    </>
  );
}
