import { buildDirectoryTreeString, buildFilesPayloadString } from "@/lib/utils";
import { google } from "@ai-sdk/google";
import { generateText } from "ai";
import { withLangfuseTrace } from "@/lib/langfuse";

export const POST = async (request: Request) => {
  const { filesWithContent, filePaths } = await request.json();
  const folderStructure = buildDirectoryTreeString(filePaths);
  const codePayload = buildFilesPayloadString(filesWithContent);

  console.log("folderStructure", folderStructure, codePayload);

  const data = await withLangfuseTrace(
    "migrate-transform",
    { fileCount: Array.isArray(filePaths) ? filePaths.length : 0 },
    async () => {
      const result = await generateText({
        model: google("gemini-2.5-flash"),
        prompt:
          "convert the repository files to javascript codebase and return the files in a zip file",
        system:
          "Given a folder structure and code files, convert the codebase to JavaScript. Ensure that the folder structure remains intact and all files are converted appropriately. Return the converted files in a zip file format.",
        experimental_telemetry: {
          isEnabled: true,
          recordInputs: false,
          recordOutputs: false,
          functionId: "migrate-transform",
        },
      });
      return { text: result.text };
    },
  );

  console.log("Migration response length:", data.text.length);

  return new Response(JSON.stringify({ value: "q" }), {
    // headers: { "Content-Type": "application/zip" },
  });
};
