import { createHmac } from "node:crypto";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../../auth";

const apiBaseUrl =
  process.env.NEXT_PUBLIC_APP_ENV === "prod"
    ? process.env.HOJI_API_BASE_URL_PRODUCTION
    : process.env.HOJI_API_BASE_URL_LOCAL;

if (!apiBaseUrl) {
  throw new Error(
    "The API base URL for the current environment is not configured"
  );
}

function base64Url(value: string) {
  return Buffer.from(value).toString("base64url");
}

function createApiToken(session: {
  user?: { id?: string | null; email?: string | null; name?: string | null };
}) {
  const secret = process.env.HOJI_API_JWT_SECRET;
  const user = session.user;

  if (!secret || !user?.id || !user.email) {
    throw new Error("HOJI_API_JWT_SECRET and an authenticated user are required");
  }

  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64Url(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      name: user.name ?? null,
      iss: "hoji-ui",
      aud: "hoji-api",
      iat: now,
      exp: now + 60 * 5,
    })
  );
  const unsignedToken = `${header}.${payload}`;
  const signature = createHmac("sha256", secret)
    .update(unsignedToken)
    .digest("base64url");

  return `${unsignedToken}.${signature}`;
}

async function proxyJobs(request: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return Response.json({ error: "Authentication required" }, { status: 401 });
  }

  let apiToken: string;
  try {
    apiToken = createApiToken(session);
  } catch (error) {
    console.error(error);
    return Response.json(
      { error: "API authentication is not configured" },
      { status: 500 }
    );
  }

  const upstream = await fetch(`${apiBaseUrl}/jobs`, {
    method: request.method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiToken}`,
    },
    body: request.method === "POST" ? await request.text() : undefined,
    cache: "no-store",
  });

  return new Response(await upstream.text(), {
    status: upstream.status,
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type":
        upstream.headers.get("content-type") ?? "application/json",
    },
  });
}

export { proxyJobs as GET, proxyJobs as POST };
