// utils/formatContext.ts

export function buildDirectoryTreeString(filePaths: string[]): string {
  return filePaths.map((p) => `- ${p}`).join("\n");
}

export function buildFilesPayloadString(
  files: { relativePath: string; content: string }[]
): string {
  return files
    .map((f) => `--- FILE: ${f.relativePath} ---\n${f.content}\n`)
    .join("\n\n");
}
