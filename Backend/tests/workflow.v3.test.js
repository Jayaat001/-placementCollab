const wf = require("../src/utils/applicationWorkflow");

const { STATUSES } = wf;

describe("applicationWorkflow constants", () => {
  it("has the 7 v3 statuses in pipeline order", () => {
    expect(STATUSES).toEqual(["Saved", "Applied", "Shortlisted", "Interview", "Selected", "Rejected", "Withdrawn"]);
  });

  it("defaultBy follows the migration rule", () => {
    const by = Object.fromEntries(STATUSES.map((s) => [s, wf.defaultBy(s)]));
    expect(by).toEqual({
      Saved: "student",
      Applied: "student",
      Shortlisted: "recruiter",
      Interview: "recruiter",
      Selected: "recruiter",
      Rejected: "recruiter",
      Withdrawn: "student",
    });
  });
});

describe("student create (POST)", () => {
  it("save -> Saved and apply -> Applied on an open job; default is save", () => {
    expect(wf.studentCreate("save")).toEqual({ ok: true, status: "Saved" });
    expect(wf.studentCreate("apply")).toEqual({ ok: true, status: "Applied" });
    expect(wf.studentCreate()).toEqual({ ok: true, status: "Saved" });
  });

  it("refuses both actions on a closed job", () => {
    for (const a of ["save", "apply"]) {
      expect(wf.studentCreate(a, { jobOpen: false })).toEqual({ ok: false, error: "Applications for this drive are closed" });
    }
  });

  it("rejects withdraw and unknown actions", () => {
    for (const a of ["withdraw", "remove", "Interview"]) {
      const r = wf.studentCreate(a);
      expect(r.ok).toBe(false);
      expect(r.field).toBe("action");
    }
  });
});

describe("student actions (PATCH): every status x action", () => {
  const allowed = {
    apply: { Saved: "Applied" },
    withdraw: { Applied: "Withdrawn", Shortlisted: "Withdrawn", Interview: "Withdrawn" },
  };

  for (const action of ["apply", "withdraw"]) {
    for (const current of STATUSES) {
      const expected = allowed[action][current];
      it(`${action} from ${current} -> ${expected || "400"}`, () => {
        const r = wf.studentAction(current, action);
        if (expected) expect(r).toEqual({ ok: true, status: expected });
        else {
          expect(r.ok).toBe(false);
          expect(typeof r.error).toBe("string");
        }
      });
    }
  }

  it("final statuses (Selected, Rejected, Withdrawn) refuse every action with a 'final' message", () => {
    for (const current of wf.FINAL_FOR_STUDENT) {
      for (const action of ["apply", "withdraw"]) {
        const r = wf.studentAction(current, action);
        expect(r.ok).toBe(false);
        expect(r.error).toMatch(/can no longer be changed/);
      }
    }
  });

  it("apply needs an open job, withdraw does not", () => {
    expect(wf.studentAction("Saved", "apply", { jobOpen: false })).toEqual({ ok: false, error: "Applications for this drive are closed" });
    expect(wf.studentAction("Interview", "withdraw", { jobOpen: false })).toEqual({ ok: true, status: "Withdrawn" });
  });

  it("save is not an update action", () => {
    expect(wf.studentAction("Saved", "save")).toMatchObject({ ok: false, field: "action" });
  });
});

describe("legacy applicationStatus alias (student PATCH)", () => {
  it("maps every status for every current status", () => {
    for (const current of STATUSES) {
      for (const status of STATUSES) {
        const r = wf.studentStatusAlias(current, status);
        if (status === current) expect(r).toEqual({ ok: true, noop: true });
        else if (status === "Applied") expect(r).toEqual({ ok: true, action: "apply" });
        else if (status === "Withdrawn") expect(r).toEqual({ ok: true, action: "withdraw" });
        else if (status === "Saved") expect(r).toMatchObject({ ok: false, field: "applicationStatus", error: expect.stringMatching(/back to Saved/) });
        else expect(r).toEqual({ ok: false, field: "applicationStatus", error: "This status is updated by the recruiter" });
      }
    }
  });

  it("rejects unknown statuses", () => {
    expect(wf.studentStatusAlias("Saved", "Hired")).toMatchObject({ ok: false, field: "applicationStatus" });
  });
});

describe("remove", () => {
  it("is allowed only while Saved or Withdrawn", () => {
    expect(STATUSES.filter(wf.canRemove)).toEqual(["Saved", "Withdrawn"]);
  });
});

describe("previousStatus", () => {
  it("returns the latest status that differs from the current one", () => {
    const tl = (...s) => s.map((status) => ({ status }));
    expect(wf.previousStatus(tl("Saved", "Applied", "Shortlisted", "Interview", "Interview", "Rejected"), "Rejected")).toBe("Interview");
    expect(wf.previousStatus(tl("Applied", "Rejected"), "Rejected")).toBe("Applied");
    expect(wf.previousStatus(tl("Rejected"), "Rejected")).toBeNull();
    expect(wf.previousStatus(undefined, "Rejected")).toBeNull();
  });
});

describe("recruiter transitions: every status x target", () => {
  // Expected outcome without a round (non-Interview targets); "f" = forward, "b" = one step back
  const NON_INTERVIEW = {
    Saved: {},
    Applied: { Shortlisted: "f", Rejected: "f" },
    Shortlisted: { Applied: "b", Rejected: "f" },
    Interview: { Shortlisted: "b", Selected: "f", Rejected: "f" },
    Selected: {},
    Rejected: { Applied: "b", Shortlisted: "b" }, // previous unknown -> any earlier stage
    Withdrawn: {},
  };
  const roundsCount = 3;

  for (const current of STATUSES) {
    for (const next of STATUSES.filter((s) => s !== "Interview")) {
      const exp = NON_INTERVIEW[current][next];
      it(`${current} -> ${next}: ${exp ? (exp === "f" ? "forward" : "back") : "400"}`, () => {
        const r = wf.recruiterTransition({ current, next, currentRound: current === "Interview" ? 1 : null, roundsCount });
        if (exp) {
          expect(r.ok).toBe(true);
          expect(r.status).toBe(next);
          expect(r.direction).toBe(exp === "f" ? "forward" : "back");
        } else {
          expect(r.ok).toBe(false);
          expect(r.field).toBeDefined();
        }
      });
    }
  }

  // Interview target with a valid round (2 > currentRound 1 for an Interview row)
  const TO_INTERVIEW = { Shortlisted: "forward", Interview: "forward", Selected: "back", Rejected: "back" };
  for (const current of STATUSES) {
    it(`${current} -> Interview(round 2): ${TO_INTERVIEW[current] || "400"}`, () => {
      const r = wf.recruiterTransition({ current, next: "Interview", round: 2, currentRound: current === "Interview" ? 1 : null, roundsCount });
      if (TO_INTERVIEW[current]) expect(r).toEqual({ ok: true, status: "Interview", currentRound: 2, direction: TO_INTERVIEW[current] });
      else expect(r.ok).toBe(false);
    });
  }

  it("never touches Saved or Withdrawn applications, and never moves to them", () => {
    for (const current of ["Saved", "Withdrawn"]) {
      for (const next of STATUSES) {
        expect(wf.recruiterTransition({ current, next, round: 0, roundsCount }).ok).toBe(false);
      }
    }
    for (const current of ["Applied", "Shortlisted", "Interview", "Selected", "Rejected"]) {
      for (const next of ["Saved", "Withdrawn"]) {
        expect(wf.recruiterTransition({ current, next, roundsCount }).error).toMatch(new RegExp(`can't move an application to ${next}`));
      }
    }
  });

  it("rejects unknown target statuses", () => {
    expect(wf.recruiterTransition({ current: "Applied", next: "Hired" })).toMatchObject({ ok: false, field: "applicationStatus" });
  });
});

describe("recruiter rounds", () => {
  const base = { current: "Shortlisted", next: "Interview", roundsCount: 3 };

  it("requires a round for Interview and range-checks it", () => {
    expect(wf.recruiterTransition({ ...base })).toEqual({ ok: false, error: "Round is required for Interview", field: "round" });
    expect(wf.recruiterTransition({ ...base, round: null }).field).toBe("round");
    expect(wf.recruiterTransition({ ...base, round: 3 })).toEqual({ ok: false, error: "Round must be between 0 and 2", field: "round" });
    expect(wf.recruiterTransition({ ...base, round: -1 }).field).toBe("round");
    expect(wf.recruiterTransition({ ...base, round: 1.5 }).field).toBe("round");
    expect(wf.recruiterTransition({ ...base, round: "1" }).field).toBe("round");
    expect(wf.recruiterTransition({ ...base, round: 0, roundsCount: 0 })).toMatchObject({ ok: false, field: "round", error: expect.stringMatching(/no selection rounds/) });
    expect(wf.recruiterTransition({ ...base, round: 0 })).toEqual({ ok: true, status: "Interview", currentRound: 0, direction: "forward" });
    expect(wf.recruiterTransition({ ...base, round: 2 })).toMatchObject({ ok: true, currentRound: 2 });
  });

  it("Interview -> Interview: later rounds forward, one round back, not the same or two back", () => {
    const at = (currentRound, round) => wf.recruiterTransition({ current: "Interview", next: "Interview", round, currentRound, roundsCount: 4 });
    expect(at(0, 1)).toMatchObject({ ok: true, currentRound: 1, direction: "forward" });
    expect(at(0, 3)).toMatchObject({ ok: true, currentRound: 3, direction: "forward" }); // skipping is allowed
    expect(at(2, 1)).toMatchObject({ ok: true, currentRound: 1, direction: "back" });
    expect(at(2, 2)).toMatchObject({ ok: false, field: "round" });
    expect(at(3, 1)).toMatchObject({ ok: false, field: "round", error: expect.stringMatching(/one round/) });
    expect(at(null, 0)).toMatchObject({ ok: true, currentRound: 0 }); // migrated rows without a round
  });

  it("Rejected keeps the round reached (or records a sent one); Selected keeps it; going back to Shortlisted/Applied clears it", () => {
    expect(wf.recruiterTransition({ current: "Interview", next: "Rejected", currentRound: 1, roundsCount: 3 })).toMatchObject({ ok: true, currentRound: 1 });
    expect(wf.recruiterTransition({ current: "Applied", next: "Rejected", currentRound: null, roundsCount: 3 })).toMatchObject({ ok: true, currentRound: null });
    expect(wf.recruiterTransition({ current: "Interview", next: "Rejected", round: 2, currentRound: 1, roundsCount: 3 })).toMatchObject({ ok: true, currentRound: 2 });
    expect(wf.recruiterTransition({ current: "Interview", next: "Rejected", round: 9, currentRound: 1, roundsCount: 3 })).toMatchObject({ ok: false, field: "round" });
    expect(wf.recruiterTransition({ current: "Interview", next: "Selected", currentRound: 2, roundsCount: 3 })).toMatchObject({ ok: true, currentRound: 2 });
    expect(wf.recruiterTransition({ current: "Interview", next: "Shortlisted", currentRound: 2, roundsCount: 3 })).toMatchObject({ ok: true, currentRound: null });
    expect(wf.recruiterTransition({ current: "Shortlisted", next: "Applied", roundsCount: 3 })).toMatchObject({ ok: true, currentRound: null });
  });

  it("a Rejected application can only go back to the status it was rejected from", () => {
    const fromRejected = (previous, next, round) => wf.recruiterTransition({ current: "Rejected", next, round, previous, currentRound: 1, roundsCount: 3 }).ok;
    expect(fromRejected("Interview", "Interview", 1)).toBe(true);
    expect(fromRejected("Interview", "Shortlisted")).toBe(false);
    expect(fromRejected("Interview", "Applied")).toBe(false);
    expect(fromRejected("Shortlisted", "Shortlisted")).toBe(true);
    expect(fromRejected("Shortlisted", "Interview", 0)).toBe(false);
    expect(fromRejected("Applied", "Applied")).toBe(true);
    expect(fromRejected("Applied", "Shortlisted")).toBe(false);
    // never straight to Selected, never Rejected again
    expect(fromRejected("Interview", "Selected")).toBe(false);
    expect(fromRejected("Interview", "Rejected")).toBe(false);
  });

  it("Selected can only go back to Interview (with a round)", () => {
    expect(wf.recruiterTransition({ current: "Selected", next: "Interview", currentRound: 2, roundsCount: 3 })).toMatchObject({ ok: false, field: "round" });
    expect(wf.recruiterTransition({ current: "Selected", next: "Interview", round: 2, currentRound: 2, roundsCount: 3 })).toMatchObject({ ok: true, direction: "back" });
    expect(wf.recruiterTransition({ current: "Selected", next: "Rejected", roundsCount: 3 }).ok).toBe(false);
  });

  it("Applied cannot jump straight to Interview or Selected", () => {
    expect(wf.recruiterTransition({ current: "Applied", next: "Interview", round: 0, roundsCount: 3 })).toMatchObject({ ok: false, error: expect.stringMatching(/Shortlist/) });
    expect(wf.recruiterTransition({ current: "Applied", next: "Selected", roundsCount: 3 }).ok).toBe(false);
    expect(wf.recruiterTransition({ current: "Shortlisted", next: "Selected", roundsCount: 3 }).ok).toBe(false);
  });
});
