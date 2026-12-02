const mongoose = require("mongoose");
const { STATUSES } = require("../utils/applicationWorkflow");

// An application references exactly one of `job` (v2) or `resource` (legacy rows).
// Unset refs are left undefined (never stored as null) so the partial indexes below skip them.
const placementApplicationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", default: undefined },
    resource: { type: mongoose.Schema.Types.ObjectId, ref: "PlacementResource", default: undefined },
    applicationStatus: { type: String, enum: STATUSES, default: "Saved" },
    notes: { type: String, default: "" },
    // v3: index into job.rounds; null until an Interview round is set (kept on Rejected/Selected)
    currentRound: { type: Number, default: null },
    timeline: {
      type: [
        {
          _id: false,
          status: { type: String, enum: STATUSES, required: true },
          at: { type: Date, default: Date.now },
          // v3 (no defaults on purpose: old entries are backfilled by the seed migration)
          by: { type: String, enum: ["student", "recruiter"] },
          round: { type: Number },
          roundName: { type: String },
          message: { type: String },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

placementApplicationSchema.pre("validate", function () {
  const hasJob = this.job != null;
  const hasResource = this.resource != null;
  if (hasJob === hasResource) {
    this.invalidate("job", "An application must reference exactly one of job or resource");
  }
});

// Partial: legacy {user, resource} uniqueness must ignore job rows (and vice versa).
// The old non-partial `user_1_resource_1` index is dropped by the seed migration.
placementApplicationSchema.index(
  { user: 1, resource: 1 },
  { unique: true, name: "user_resource_unique", partialFilterExpression: { resource: { $type: "objectId" } } }
);
placementApplicationSchema.index(
  { user: 1, job: 1 },
  { unique: true, name: "user_job_unique", partialFilterExpression: { job: { $type: "objectId" } } }
);
placementApplicationSchema.index({ job: 1 });

const PlacementApplication = mongoose.model("PlacementApplication", placementApplicationSchema);
PlacementApplication.STATUSES = STATUSES;
module.exports = PlacementApplication;
