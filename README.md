# hoji-ui

A simple web UI for sending notes to a thermal printer. It currently provides line-by-line memo editing, print preview, and local queue/history views.

## Document Data Structure

Each line is stored as an object in the `lines` array. Empty lines are preserved as objects with an empty `text` value.

```json
{
  "version": 1,
  "lines": [
    {
      "text": "Grüße aus Berlin!",
      "fontSize": "large",
      "bold": true,
      "align": "center"
    },
    {
      "text": "Heute ist ein guter Tag.",
      "fontSize": "normal",
      "bold": false,
      "align": "left"
    }
  ]
}
```

Keeping styles at the line level makes it easy to add more block types later, such as images, QR codes, underlines, and line spacing. Document-wide settings can be added next to `version`.

## API Connection and CORS

The CORS issue between the browser and the Go API, along with the current Next.js proxy setup, is documented in [LEARNING.md](LEARNING.md).

## Running Locally

Install the dependencies and start the development server:

```bash
npm install
npm run dev
```

The runtime environment is selected with `NEXT_PUBLIC_APP_ENV`:

```bash
NEXT_PUBLIC_APP_ENV=local npm run dev
```

The API URLs are managed through environment variables. `local` uses `HOJI_API_BASE_URL_LOCAL`, while `production` uses `HOJI_API_BASE_URL_PRODUCTION`.

The UI sends both the plain `text` field and the extended `document` field to the Go backend's `POST /jobs` endpoint. Persistent queue/history storage and ESP32 integration will be connected as the Go API is expanded.

## Google Login

The Google login UI uses Auth.js. Configure the following environment variables before using it:

```env
AUTH_SECRET=generate-a-long-random-secret
AUTH_GOOGLE_ID=your-google-client-id
AUTH_GOOGLE_SECRET=your-google-client-secret
AUTH_ALLOWED_EMAILS=your-email@gmail.com
NEXTAUTH_URL=http://localhost:3000
```

Only email addresses listed in `AUTH_ALLOWED_EMAILS` can sign in. For multiple users, separate addresses with commas:

Use `NEXTAUTH_URL=https://hojicha.nijoos.com` on the VPS.

```env
AUTH_ALLOWED_EMAILS=first@gmail.com,second@gmail.com
```

The current implementation creates a Next.js session. User-specific JWT validation in the Go API will be added in a later backend step.
