const apiBaseUrl =
  process.env.NEXT_PUBLIC_APP_ENV === "prod"
    ? process.env.HOJI_API_BASE_URL_PRODUCTION
    : process.env.HOJI_API_BASE_URL_LOCAL;

if (!apiBaseUrl) {
  throw new Error(
    "The API base URL for the current environment is not configured"
  );
}

export async function POST(request: Request) {
  const upstream = await fetch(`${apiBaseUrl}/jobs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: await request.text(),
    cache: "no-store",
  });

  return new Response(await upstream.text(), {
    status: upstream.status,
    headers: {
      "Content-Type":
        upstream.headers.get("content-type") ?? "application/json",
    },
  });
}
