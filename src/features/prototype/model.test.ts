import { describe, expect, it } from "vitest";
import { initialState, transition, stateSchema, type State } from "./model";
const time = "2026-11-03T10:00:00.000Z";
function as(state: State, id: string) {
  return transition(state, { type: "select_person", id });
}
function submitted() {
  const s = as(initialState(), "candidate-anna");
  return transition(
    s,
    {
      type: "submit",
      jobId: s.jobs[0].id,
      notes: "Original notes",
      generated: "Generated copy",
      answer: "Approved application with sufficient context.",
      consent: true,
    },
    time,
    "application-anna",
  );
}
describe("coherent browser scenario", () => {
  it("requires approval and prevents duplicate applications", () => {
    const s = as(initialState(), "candidate-anna");
    const input = {
      type: "submit" as const,
      jobId: s.jobs[0].id,
      notes: "",
      generated: "",
      answer: "Approved application with sufficient context.",
      consent: false,
    };
    expect(() => transition(s, input, time)).toThrow("Zatwierdź");
    expect(() => transition(submitted(), { ...input, consent: true }, time)).toThrow("już wysłana");
    expect(s.applications).toHaveLength(initialState().applications.length);
    expect(s.applications.filter((x) => x.candidateId === "candidate-anna")).toHaveLength(0);
  });
  it("records the optional AI conversation once, only for the candidate's own application", () => {
    const s = submitted();
    const answers = [
      { id: "own" as const, question: "Która część?", answer: "Wprowadziłam zmianę." },
    ];
    const summary = { project: "Projekt", own: "Wprowadziłam zmianę.", effect: "", lesson: "" };
    const declined = transition(
      s,
      { type: "scope_decline", applicationId: "application-anna" },
      time,
    );
    expect(declined.applications.at(-1)?.scope).toEqual({ status: "declined", decidedAt: time });
    const approved = transition(
      declined,
      { type: "scope_approve", applicationId: "application-anna", answers, summary },
      time,
    );
    expect(approved.applications.at(-1)?.scope).toMatchObject({ status: "approved", summary });
    expect(approved.applications.at(-1)?.answer).toBe(s.applications.at(-1)?.answer);
    expect(() =>
      transition(approved, { type: "scope_decline", applicationId: "application-anna" }, time),
    ).toThrow("już wysłane");
    expect(() =>
      transition(
        as(approved, "candidate-marek"),
        { type: "scope_decline", applicationId: "application-anna" },
        time,
      ),
    ).toThrow("Nie znaleziono");
    expect(() =>
      transition(
        s,
        {
          type: "scope_approve",
          applicationId: "application-anna",
          answers,
          summary: { ...summary, own: " " },
        },
        time,
      ),
    ).toThrow();
  });
  it("seeds hidden synthetic candidates for the employer list and parses old saves", () => {
    const s = initialState();
    const seeded = s.applications.filter((x) => x.candidateId.startsWith("seed-"));
    expect(seeded).toHaveLength(8);
    expect(new Set(seeded.map((x) => x.jobTitle))).toEqual(new Set(["AI Operations Specialist"]));
    expect(s.people.filter((p) => p.pickerHidden)).toHaveLength(8);
    const legacy = structuredClone(s);
    for (const a of legacy.applications) delete a.scope;
    expect(() => stateSchema.parse(legacy)).not.toThrow();
  });
  it("preserves approved sources while profile and notes evolve", () => {
    const s = submitted();
    const app = s.applications.at(-1)!;
    const changed = transition(s, {
      type: "profile",
      value: {
        name: "Updated Name",
        headline: "Updated Headline",
        bio: "Changed",
        location: "Wrocław",
      },
    });
    expect(changed.applications.at(-1)).toEqual(app);
    expect(app.candidateName).toBe("Anna Kowalska");
    expect(app.sourceNotes).toBe("Original notes");
    expect(app.generatedAnswer).toBe("Generated copy");
  });
  it("supports employer review through conversation and continuation without skipping stages", () => {
    let s = as(submitted(), "employer-brightlabs");
    expect(() =>
      transition(
        s,
        { type: "stage", applicationId: "application-anna", stage: "continued", note: "" },
        time,
      ),
    ).toThrow();
    for (const stage of [
      "reviewed",
      "interview_invited",
      "first_conversation_held",
      "continued",
      "hired",
    ] as const)
      s = transition(
        s,
        { type: "stage", applicationId: "application-anna", stage, note: "Employer note" },
        time,
      );
    expect(s.applications.at(-1)?.stage).toBe("hired");
    expect(s.applications.at(-1)?.events).toHaveLength(6);
  });
  it("rejects another employer’s stage writes and another candidate’s withdrawal", () => {
    expect(() =>
      transition(
        as(submitted(), "employer-northstar"),
        { type: "stage", applicationId: "application-anna", stage: "reviewed", note: "" },
        time,
      ),
    ).toThrow();
    expect(() =>
      transition(
        as(submitted(), "candidate-marek"),
        { type: "withdraw", applicationId: "application-anna" },
        time,
      ),
    ).toThrow();
  });
  it("makes withdrawal terminal and keeps drafts and saved jobs person-specific", () => {
    let s = submitted();
    s = transition(s, { type: "withdraw", applicationId: "application-anna" }, time);
    expect(() =>
      transition(
        as(s, "employer-brightlabs"),
        { type: "stage", applicationId: "application-anna", stage: "reviewed", note: "" },
        time,
      ),
    ).toThrow();
    s = transition(s, {
      type: "draft",
      jobId: s.jobs[1].id,
      notes: "Notes",
      generated: "Output",
      answer: "Edited",
    });
    s = transition(s, { type: "toggle_saved", jobId: s.jobs[1].id });
    expect(s.drafts[0].candidateId).toBe("candidate-anna");
    expect(s.saved[0].candidateId).toBe("candidate-anna");
  });
  it("validates broken references, duplicate submissions and invalid histories on import", () => {
    const s = submitted();
    s.applications.push({ ...s.applications.at(-1)!, id: "another-id" });
    expect(stateSchema.safeParse(s).success).toBe(false);
    const broken = submitted();
    broken.applications.at(-1)!.events.push({ stage: "hired", at: time, note: "" });
    broken.applications.at(-1)!.stage = "hired";
    expect(stateSchema.safeParse(broken).success).toBe(false);
    const unknown = initialState();
    unknown.jobs[0].companyId = "missing";
    expect(stateSchema.safeParse(unknown).success).toBe(false);
  });
  it("only publishes own-company jobs and keeps submitted job snapshots unchanged", () => {
    const state = as(submitted(), "employer-brightlabs");
    const updated = { ...state.jobs[0], title: "Updated public role" };
    const result = transition(state, { type: "publish", job: updated });
    expect(result.jobs[0].title).toBe("Updated public role");
    expect(result.applications.at(-1)?.jobTitle).toBe("AI Product Manager");
    expect(() =>
      transition(as(state, "employer-northstar"), { type: "publish", job: updated }),
    ).toThrow();
    expect(() =>
      transition(state, { type: "publish", job: { ...updated, salaryMin: 500, salaryMax: 1 } }),
    ).toThrow();
  });
});
