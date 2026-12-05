import { buildDirectoryTreeString, buildFilesPayloadString } from "@/lib/utils";
import { google } from "@ai-sdk/google";
import { generateText } from "ai";

export const POST = async (request: Request) => {
  const { filesWithContent, filePaths } = await request.json();
  const folderStructure = buildDirectoryTreeString(filePaths);
  const codePayload = buildFilesPayloadString(filesWithContent);

  console.log("folderStructure", folderStructure, codePayload);

  const data = await generateText({
    model: google("gemini-2.5-flash"),
    prompt:
      "convert the repository files to javascript codebase and return the files in a zip file",
    system:
      "Given a folder structure and code files, convert the codebase to JavaScript. Ensure that the folder structure remains intact and all files are converted appropriately. Return the converted files in a zip file format.",
  });

  console.log("dataafterparse", data);

  return new Response(JSON.stringify({ value: "q" }), {
    // headers: { "Content-Type": "application/zip" },
  });
};
