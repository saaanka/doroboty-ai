import { Link } from "react-router";
import type { Application } from "./model";
import { stageLabels } from "./model";
import { daysLabel, daysSince, groupDescriptions, groupLabels, type ScopeGroup } from "./scope";
import {
  AssessmentEvidence,
  ScopeSummaryList,
  approvedSummary,
  assessApplication,
} from "./scope-view";

const order: ScopeGroup[] = ["invite", "ask", "mismatch"];

/** Recruiter list grouped by the simulated AI assessment (E4 "nowy przepływ" view). */
export function CandidateGroups({
  applications,
  now = new Date(),
}: {
  applications: Application[];
  now?: Date;
}) {
  const rows = applications
    .map((application) => ({
      application,
      assessment: assessApplication(application),
      days: daysSince(application.events[0].at, now),
    }))
    .sort((a, b) => a.days - b.days);
  return (
    <div className="scope-groups">
      <p className="record-caption scope-simulation-note">
        Grupy przypisują jawne reguły na podstawie rozmowy z AI albo odpowiedzi z formularza. To
        podpowiedź: AI nikogo nie odrzuca samo, a wszyscy kandydaci zostają na liście.
      </p>
      {order.map((group) => {
        const items = rows.filter((row) => row.assessment.group === group);
        const headingId = `scope-group-${group}`;
        return (
          <section
            key={group}
            className="scope-group"
            data-group={group}
            aria-labelledby={headingId}
          >
            <header className="scope-group-header">
              <h2 id={headingId}>
                {groupLabels[group]} <span className="scope-group-count">({items.length})</span>
              </h2>
              <p>{groupDescriptions[group]}</p>
            </header>
            {items.length ? (
              <ul className="scope-group-list">
                {items.map(({ application, assessment, days }) => {
                  const summary = approvedSummary(application);
                  return (
                    <li key={application.id} className="prototype-panel scope-candidate">
                      <div className="scope-candidate-head">
                        <div>
                          <Link
                            className="text-xl font-semibold text-[var(--gui-link)]"
                            to={`/app/kandydaci/${application.id}`}
                          >
                            {application.candidateName}
                          </Link>
                          <p className="text-muted-foreground">{application.jobTitle}</p>
                        </div>
                        <p className="scope-days">
                          <time dateTime={application.events[0].at}>{daysLabel(days)}</time>
                        </p>
                      </div>
                      <p className="scope-reason">{assessment.reason}</p>
                      <p className="record-caption">
                        {assessment.source === "conversation"
                          ? "Na podstawie rozmowy z AI i podsumowania zatwierdzonego przez kandydata."
                          : "Bez rozmowy z AI."}{" "}
                        Etap: {stageLabels[application.stage]}.
                      </p>
                      <details className="scope-details">
                        <summary>Pokaż, na czym to oparto</summary>
                        <AssessmentEvidence assessment={assessment} />
                        {summary && (
                          <>
                            <h4 className="scope-subheading">Mój zakres</h4>
                            <ScopeSummaryList summary={summary} />
                          </>
                        )}
                      </details>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="record-caption">Brak kandydatów w tej grupie.</p>
            )}
          </section>
        );
      })}
    </div>
  );
}
