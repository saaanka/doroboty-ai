import type { Application } from "./model";
import {
  assessScope,
  groupLabels,
  summaryLabels,
  type ScopeAssessment,
  type ScopeSummary,
} from "./scope";

export function approvedSummary(application: Pick<Application, "scope">) {
  return application.scope?.status === "approved" ? application.scope.summary : undefined;
}

export function assessApplication(application: Pick<Application, "scope" | "answer">) {
  return assessScope({ summary: approvedSummary(application), answer: application.answer });
}

/** Candidate-approved "Mój zakres" summary as a definition list. */
export function ScopeSummaryList({ summary }: { summary: ScopeSummary }) {
  return (
    <dl className="scope-summary">
      {(Object.keys(summaryLabels) as (keyof ScopeSummary)[])
        .filter((key) => summary[key].trim())
        .map((key) => (
          <div key={key}>
            <dt>{summaryLabels[key]}</dt>
            <dd>{summary[key]}</dd>
          </div>
        ))}
    </dl>
  );
}

export function GroupLabel({ group }: { group: ScopeAssessment["group"] }) {
  return (
    <span className="scope-group-label" data-group={group}>
      {groupLabels[group]}
    </span>
  );
}

/** Employer-facing evidence: quotes from the candidate and suggested follow-up questions. */
export function AssessmentEvidence({ assessment }: { assessment: ScopeAssessment }) {
  return (
    <div className="scope-evidence">
      {assessment.quotes.length > 0 ? (
        <>
          <h4>Na czym to oparto</h4>
          <ul className="scope-quotes">
            {assessment.quotes.map((quote) => (
              <li key={quote}>
                <q>{quote}</q>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="record-caption">W opisie nie ma zdań o własnej pracy ani jej efekcie.</p>
      )}
      {assessment.followUps.length > 0 && (
        <>
          <h4>Warto dopytać</h4>
          <ul className="scope-follow-ups">
            {assessment.followUps.map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** Full employer tab content: group, reason, evidence and the candidate's summary. */
export function EmployerScopeSection({ application }: { application: Application }) {
  const assessment = assessApplication(application);
  const summary = approvedSummary(application);
  return (
    <>
      <h3>Mój zakres i ocena AI</h3>
      <div className="scope-assessment">
        <GroupLabel group={assessment.group} />
        <p>{assessment.reason}</p>
        <p className="record-caption">AI nikogo nie odrzuca samo. Decyzja należy do Ciebie.</p>
      </div>
      <AssessmentEvidence assessment={assessment} />
      {summary ? (
        <>
          <h4 className="scope-subheading">Podsumowanie zatwierdzone przez kandydata</h4>
          <ScopeSummaryList summary={summary} />
        </>
      ) : (
        <p className="record-caption">
          {application.scope?.status === "declined"
            ? "Kandydat nie skorzystał z rozmowy z AI."
            : "Kandydat nie odbył jeszcze rozmowy z AI."}
        </p>
      )}
      <p className="record-caption scope-simulation-note">
        Prototyp: grupę przypisują jawne reguły, a nie model AI. To podpowiedź, nie ocena trafności.
      </p>
    </>
  );
}
