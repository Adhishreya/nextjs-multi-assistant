const searchHandler = async (query: string): Promise<string> => {
  await new Promise((resolve) => setTimeout(resolve, 1000));

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const response = await fetch(`${baseUrl}/api/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: query }),
  });

  const responseText = await response.text();

  if (!response.ok) {
    let message = `Search API failed with status ${response.status}`;

    if (responseText) {
      try {
        const errorData = JSON.parse(responseText);
        message = errorData.error || message;
      } catch {
        message = responseText;
      }
    }

    throw new Error(message);
  }

  return responseText;
};

export { searchHandler };