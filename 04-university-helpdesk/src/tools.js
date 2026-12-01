import { tool } from "langchain";
import * as z from "zod";
import { getUniversityInformation } from "./lookup.js";

/**
 * Custom tool: the JavaScript variable is `universityInformationTool`, while the
 * LLM-facing name is `get_university_information`. The LLM only sees the name,
 * description and schema; LangChain runs the callback on our server.
 */
export const universityInformationTool = tool(
  async ({ topic }) => {
    const result = getUniversityInformation(topic);
    console.log(
      `[tool] get_university_information topic="${topic}" -> ${result.found ? `found "${result.topic}"` : "not found"}`
    );
    return JSON.stringify(result);
  },
  {
    name: "get_university_information",
    description:
      "Retrieves the official university policy or information for ONE topic. " +
      "Available topics: attendance, examination, fees, library, assignments, scholarship. " +
      "Call it once per topic; call it several times when a question covers several topics. " +
      "Returns found=false when the university has no information on that topic.",
    schema: z.object({
      topic: z
        .string()
        .trim()
        .min(1, "topic must not be empty")
        .max(100)
        .describe(
          "The single university topic to look up, e.g. 'library' for opening hours or 'fees' for payment deadlines."
        ),
    }),
  }
);
