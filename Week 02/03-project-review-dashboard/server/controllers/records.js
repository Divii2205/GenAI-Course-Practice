import Rubric from "../models/Rubric.js";
import Submission from "../models/Submission.js";
import { HttpError, sendError, db, requireId, requireText } from "../utils/http.js";

function readCriteria(criteria) {
  if (!Array.isArray(criteria) || criteria.length === 0 || criteria.length > 10) {
    throw new HttpError(400, "criteria must be a list of 1 to 10 items.");
  }
  return criteria.map((c, i) => ({
    name: requireText(c?.name, `criteria[${i}].name`, 80),
    description: requireText(c?.description, `criteria[${i}].description`, 500),
  }));
}

export async function createRubric(req, res) {
  try {
    const data = {
      title: requireText(req.body?.title, "title", 120),
      criteria: readCriteria(req.body?.criteria),
      assignmentInstructions: requireText(req.body?.assignmentInstructions, "assignmentInstructions", 3000),
    };
    return res.status(201).json(await db(() => Rubric.create(data), "creating the rubric"));
  } catch (error) {
    return sendError(res, error, "rubrics");
  }
}

export async function listRubrics(req, res) {
  try {
    return res.json(await db(() => Rubric.find().sort({ createdAt: -1 }).lean(), "listing rubrics"));
  } catch (error) {
    return sendError(res, error, "rubrics");
  }
}

export async function createSubmission(req, res) {
  try {
    const rubricId = requireId(req.body?.rubricId, "rubricId");
    const projectName = requireText(req.body?.projectName, "projectName", 120);
    const summary = requireText(req.body?.summary, "summary", 3000);
    const codeExcerpt = req.body?.codeExcerpt ?? "";
    if (typeof codeExcerpt !== "string" || codeExcerpt.length > 8000) {
      throw new HttpError(400, "codeExcerpt must be text of at most 8000 characters (it may be empty).");
    }
    if (!(await db(() => Rubric.exists({ _id: rubricId }), "reading the rubric"))) throw new HttpError(404, "Rubric not found.");
    const submission = await db(() => Submission.create({ rubricId, projectName, summary, codeExcerpt, status: "pending" }), "creating the submission");
    return res.status(201).json(submission);
  } catch (error) {
    return sendError(res, error, "submissions");
  }
}

export async function listSubmissions(req, res) {
  try {
    const list = await db(() => Submission.find().populate("rubricId", "title").sort({ createdAt: -1 }).lean(), "listing submissions");
    return res.json(list);
  } catch (error) {
    return sendError(res, error, "submissions");
  }
}
