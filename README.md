# hoji-ui

> This UI was built with OpenAI Codex.

Hoji UI is a Next.js web application for composing memos and submitting print jobs to the Hoji API. It provides line-by-line memo editing, print preview, print queue/history views, and Google sign-in with an email allowlist.

![Hoji system overview](docs/hoji-architecture.png)

## Related repositories

- [Hoji server](https://github.com/kangsjin/hoji)
- [Hoji firmware](https://github.com/kangsjin/hoji-firmware)

## Production

The production UI is available at [https://hojicha.nijoos.com](https://hojicha.nijoos.com).

Google sign-in is restricted to approved users listed in the application's allowlist.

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

## Access

Google sign-in is restricted to approved users listed in the application's allowlist. This project is maintained as a dedicated Hoji UI rather than a general-purpose starter project.
