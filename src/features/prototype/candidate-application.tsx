import { useLayoutEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { CheckCircle2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { ApplicationRecord } from "./application-record";
import type { Application } from "./model";
import { usePrototype } from "./store";
import { Notice } from "./shell";
import { ScopeSummaryList } from "./scope-view";

export function CandidateApplication({ application }: { application: Application }) {
  const { state, run } = usePrototype();
  const [params] = useSearchParams();
  const [confirming, setConfirming] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const statusRef = useRef<HTMLSpanElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const focusAfter = useRef<"status" | "trigger" | "confirm" | null>(null);
  const company = state.companies.find((item) => item.id === application.companyId);
  const terminal = ["withdrawn", "rejected", "hired"].includes(application.stage);

  useLayoutEffect(() => {
    const targets = { status: statusRef, trigger: triggerRef, confirm: confirmRef };
    if (focusAfter.current) targets[focusAfter.current].current?.focus();
    focusAfter.current = null;
  }, [confirming, application.stage]);

  const scope = application.scope;
  return (
    <>
      {params.has("zakres") && scope?.status === "approved" && (
        <Notice>
          <CheckCircle2 className="inline size-5" /> Wysłano podsumowanie „Mój zakres”. Rekruter
          zobaczy je przy Twojej aplikacji.
        </Notice>
      )}
      <ApplicationRecord
        application={application}
        companyName={company?.name ?? ""}
        audience="candidate"
        history={application.events.map(({ stage, at }) => ({ stage, at }))}
        statusRef={statusRef}
        extraSections={
          scope?.status === "approved"
            ? [
                {
                  value: "scope",
                  label: "Mój zakres",
                  content: (
                    <>
                      <h3>Mój zakres</h3>
                      <p className="record-caption">
                        Podsumowanie zatwierdzone przez Ciebie po rozmowie z AI. Widzi je rekruter.
                      </p>
                      <ScopeSummaryList summary={scope.summary} />
                    </>
                  ),
                },
              ]
            : []
        }
        footer={
          terminal ? (
            <p className="record-caption">
              {application.stage === "withdrawn"
                ? "Aplikacja została wycofana."
                : "Proces rekrutacyjny został zakończony."}
            </p>
          ) : confirming ? (
            <div className="record-withdrawal">
              <p>Czy na pewno chcesz wycofać aplikację?</p>
              <div className="record-actions">
                <Button
                  ref={confirmRef}
                  variant="destructive"
                  onClick={() => {
                    if (run({ type: "withdraw", applicationId: application.id })) {
                      focusAfter.current = "status";
                      setConfirming(false);
                      setAnnouncement("Aplikacja została wycofana.");
                    }
                  }}
                >
                  Potwierdź wycofanie
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    focusAfter.current = "trigger";
                    setConfirming(false);
                  }}
                >
                  Anuluj
                </Button>
              </div>
            </div>
          ) : (
            <div className="record-withdrawal">
              <p className="record-caption">
                To kopia aplikacji z momentu wysłania. Późniejsze zmiany profilu jej nie zmieniają.
              </p>
              <div className="record-actions">
                <Button
                  ref={triggerRef}
                  variant="outline"
                  onClick={() => {
                    focusAfter.current = "confirm";
                    setConfirming(true);
                  }}
                >
                  Wycofaj aplikację
                </Button>
              </div>
            </div>
          )
        }
      >
        {!terminal && scope?.status !== "approved" ? (
          <div className="scope-offer">
            <h3>Rozmowa o Twojej pracy</h3>
            <p className="record-caption">
              {scope?.status === "declined"
                ? "Wcześniej pominięto rozmowę. Możesz ją odbyć teraz, jeśli chcesz dopowiedzieć rekruterowi, co było Twoją pracą."
                : "Możesz dopowiedzieć rekruterowi, co było Twoją pracą. Krótka rozmowa pisemna, ok. 10 minut."}
            </p>
            <Link
              to={`/app/aplikacje/${application.id}/rozmowa`}
              className={buttonVariants({ variant: "outline" })}
            >
              Porozmawiaj z AI
            </Link>
          </div>
        ) : null}
      </ApplicationRecord>
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </>
  );
}
