// Cascade deletes so no progress/bookmark/activity rows are left dangling.
const DSAProgress = require("../models/DSAProgress");
const InterviewProgress = require("../models/InterviewProgress");
const LearningProgress = require("../models/LearningProgress");
const Bookmark = require("../models/Bookmark");
const PlacementApplication = require("../models/PlacementApplication");
const Resume = require("../models/Resume");
const StudentProfile = require("../models/StudentProfile");
const Activity = require("../models/Activity");
const PracticeAttempt = require("../models/PracticeAttempt");
const CodeDraft = require("../models/CodeDraft");

const deleteUserData = (userId) =>
  Promise.all([
    StudentProfile.deleteMany({ user: userId }),
    DSAProgress.deleteMany({ user: userId }),
    InterviewProgress.deleteMany({ user: userId }),
    LearningProgress.deleteMany({ user: userId }),
    Bookmark.deleteMany({ user: userId }),
    Resume.deleteMany({ user: userId }),
    PlacementApplication.deleteMany({ user: userId }),
    Activity.deleteMany({ user: userId }),
    PracticeAttempt.deleteMany({ user: userId }),
    CodeDraft.deleteMany({ user: userId }),
  ]);

const deleteDSAQuestionData = (id) =>
  Promise.all([
    DSAProgress.deleteMany({ question: id }),
    Bookmark.deleteMany({ resourceType: "dsa", resourceId: id }),
    CodeDraft.deleteMany({ question: id }),
  ]);

const deleteInterviewQuestionData = (id) =>
  Promise.all([InterviewProgress.deleteMany({ question: id }), Bookmark.deleteMany({ resourceType: "interview", resourceId: id })]);

const deleteLearningTopicData = (id) =>
  Promise.all([LearningProgress.deleteMany({ topic: id }), Bookmark.deleteMany({ resourceType: "learning", resourceId: id })]);

const deletePlacementResourceData = (id) =>
  Promise.all([
    PlacementApplication.deleteMany({ resource: id }),
    Bookmark.deleteMany({ resourceType: "placement", resourceId: id }),
  ]);

const deleteJobData = (id) =>
  Promise.all([PlacementApplication.deleteMany({ job: id }), Bookmark.deleteMany({ resourceType: "job", resourceId: id })]);

const deletePracticeSetData = (id) => PracticeAttempt.deleteMany({ practiceSet: id });

module.exports = {
  deleteUserData,
  deleteDSAQuestionData,
  deleteInterviewQuestionData,
  deleteLearningTopicData,
  deletePlacementResourceData,
  deleteJobData,
  deletePracticeSetData,
};
