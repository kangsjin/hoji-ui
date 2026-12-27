"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import AuthStatus from "./auth-status";

type FontSize = "normal" | "large";
type Align = "left" | "center";

type MemoLine = {
  text: string;
  fontSize: FontSize;
  bold: boolean;
  align: Align;
};

type MemoDocument = {
  version: 1;
  lines: MemoLine[];
};

type Job = {
  id: number;
  document: MemoDocument;
  status: "queued" | "acked" | "printed" | "failed";
  createdAt: string;
};

type Feedback = {
  type: "success" | "error";
  title: string;
  detail: string;
};

const emptyLine = (): MemoLine => ({
  text: "",
  fontSize: "normal",
  bold: false,
  align: "left",
});

const initialLines: MemoLine[] = [emptyLine()];

export default function HomePage() {
  const router = useRouter();
  const { status } = useSession();
  const environmentLabel =
    process.env.NEXT_PUBLIC_APP_ENV === "prod" ? "production" : "local";
  const [lines, setLines] = useState<MemoLine[]>(initialLines);
  const [jobs, setJobs] = useState<Job[]>([]);
  const pathname = usePathname();
  const [homeView, setHomeView] = useState<"write" | "queue" | "history">("write");
  const view = pathname === "/memos" ? "all" : homeView;

  function setView(next: typeof view) {
    if (next === view) return;
    if (next !== "all") setHomeView(next);
    const path = next === "all" ? "/memos" : "/";
    if (path !== pathname) window.history.pushState(null, "", path);
  }

  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const [revision, setRevision] = useState(0);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!feedback) return;
    const timeout = window.setTimeout(() => setFeedback(null), 6000);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  useEffect(() => {
    if (status !== "authenticated") return;
    const controller = new AbortController();
    async function loadJobs() {
      setLoadState("loading");
      try {
        const response = await fetch("/api/jobs", {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Cannot load jobs");
        const data = await response.json();
        if (!Array.isArray(data)) throw new Error("Invalid jobs");
        if (!controller.signal.aborted) {
          setJobs(data);
          setLoadState("ready");
        }
      } catch {
        if (!controller.signal.aborted) setLoadState("error");
      }
    }
    loadJobs();
    return () => controller.abort();
  }, [status, view, revision]);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    }
  }, [router, status]);

  const document = useMemo<MemoDocument>(
    () => ({ version: 1, lines }),
    [lines]
  );

  if (status !== "authenticated") {
    return <main className="auth-loading">Checking your sign-in status...</main>;
  }

  function updateLine(index: number, patch: Partial<MemoLine>) {
    setLines((current) =>
      current.map((line, lineIndex) =>
        lineIndex === index ? { ...line, ...patch } : line
      )
    );
  }

  function addLine() {
    setLines((current) => [...current, emptyLine()]);
  }

  function removeLine(index: number) {
    setLines((current) =>
      current.length === 1
        ? [emptyLine()]
        : current.filter((_, lineIndex) => lineIndex !== index)
    );
  }

  async function submitJob() {
    if (!lines.some((line) => line.text.trim())) {
      setFeedback({
        type: "error",
        title: "Nothing to add",
        detail: "Enter at least one line of text before adding it to the queue.",
      });
      return;
    }

    setSending(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(document),
      });
      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }
      setRevision((value) => value + 1);
      setFeedback({
        type: "success",
        title: "Added to the print queue",
        detail: "Your memo was submitted successfully.",
      });
      setLines((current) => current === lines ? [emptyLine()] : current);
    } catch {
      setFeedback({
        type: "error",
        title: "Could not add to the print queue",
        detail: "The server did not confirm the submission. Check All memos and try again.",
      });
    } finally {
      setSending(false);
    }
  }

  const queuedJobs = jobs.filter((job) => job.status === "queued");
  const historyJobs = jobs.filter((job) => job.status !== "queued");

  return (
    <main className="shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">SMART THERMAL PRINTER</p>
          <h1>hoji</h1>
        </div>
        <div className="topbar-actions">
          <AuthStatus />
          <span className="connection"><i /> {environmentLabel}</span>
        </div>
      </header>

      <nav className="tabs" aria-label="Main navigation">
        <button
          className={view === "write" ? "active" : ""}
          onClick={() => setView("write")}
        >
          New memo
        </button>
        <button
          className={view === "all" ? "active" : ""}
          onClick={() => setView("all")}
        >
          All memos
        </button>
        <button
          className={view === "queue" ? "active" : ""}
          onClick={() => setView("queue")}
        >
          Print queue {loadState === "ready" && <b>{queuedJobs.length}</b>}
        </button>
        <button
          className={view === "history" ? "active" : ""}
          onClick={() => setView("history")}
        >
          Print history
        </button>
      </nav>

      {view === "write" && (
        <section className="workspace">
          <div className="editor-panel">
            <div className="section-heading">
              <div>
                <p className="eyebrow">NEW NOTE</p>
                <h2>New memo</h2>
              </div>
              <button
                className="text-button"
                onClick={() => setLines([emptyLine()])}
              >
                Clear
              </button>
            </div>

            <div className="line-editor">
              {lines.map((line, index) => (
                <div className="line-row" key={index}>
                  <span className="line-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <textarea
                    value={line.text}
                    onChange={(event) =>
                      updateLine(index, {
                        text: event.target.value.replace(/\n/g, ""),
                      })
                    }
                    placeholder="Enter text"
                    rows={1}
                    aria-label={`Line ${index + 1}`}
                  />
                  <div className="line-tools">
                    <select
                      value={line.fontSize}
                      onChange={(event) =>
                        updateLine(index, {
                          fontSize: event.target.value as FontSize,
                        })
                      }
                      aria-label="Text size"
                    >
                      <option value="normal">Normal</option>
                      <option value="large">Large</option>
                    </select>
                    <button
                      className={line.bold ? "tool active" : "tool"}
                      onClick={() => updateLine(index, { bold: !line.bold })}
                      aria-label="Bold"
                    >
                      B
                    </button>
                    <button
                      className={
                        line.align === "center" ? "tool active" : "tool"
                      }
                      onClick={() =>
                        updateLine(index, {
                          align: line.align === "center" ? "left" : "center",
                        })
                      }
                      aria-label="Center align"
                    >
                      ≡
                    </button>
                    <button
                      className="tool remove"
                      onClick={() => removeLine(index)}
                      aria-label="Delete line"
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button className="add-line" onClick={addLine}>
              + Add line
            </button>
            <button className="primary-button" disabled={sending} onClick={submitJob}>
              Add to print queue <span>→</span>
            </button>
            {feedback && (
              <div
                className={`feedback ${feedback.type}`}
                role={feedback.type === "error" ? "alert" : "status"}
                aria-live="polite"
              >
                <span className="feedback-icon" aria-hidden="true">
                  {feedback.type === "success" ? "✓" : "!"}
                </span>
                <div>
                  <strong>{feedback.title}</strong>
                  <p>{feedback.detail}</p>
                </div>
              </div>
            )}
          </div>

          <div className="preview-panel">
            <div className="section-heading">
              <div>
                <p className="eyebrow">PREVIEW</p>
                <h2>Preview</h2>
              </div>
            </div>
            <div className="paper" aria-label="Print preview">
              {lines.map((line, index) => (
                <p
                  className={`preview-line size-${line.fontSize} ${
                    line.bold ? "is-bold" : ""
                  } align-${line.align}`}
                  key={index}
                >
                  {line.text || " "}
                </p>
              ))}
              <span className="paper-footer">HOJI / 58MM</span>
            </div>
          </div>
        </section>
      )}

      {view !== "write" && (
        <JobList
          view={view}
          jobs={view === "all" ? jobs : view === "queue" ? queuedJobs : historyJobs}
          loadState={loadState}
          refresh={() => setRevision((value) => value + 1)}
        />
      )}
    </main>
  );
}

const lists = {
  all: ["All memos", "No memos have been sent to this printer yet."],
  queue: ["Current print queue", "There are no memos waiting to print."],
  history: ["Print history", "There is no print history yet."],
};

function JobList({
  view, jobs, loadState, refresh,
}: {
  view: keyof typeof lists;
  jobs: Job[];
  loadState: "loading" | "ready" | "error";
  refresh: () => void;
}) {
  const [title, empty] = lists[view];
  return (
    <section className="list-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">SHARED PRINTER</p>
          <h2>{title}</h2>
        </div>
        <button className="text-button" onClick={refresh} disabled={loadState === "loading"}>
          Refresh
        </button>
      </div>
      {loadState !== "ready" || jobs.length === 0 ? (
        <div className="empty" role="status">
          {loadState === "loading" ? "Loading memos…" : loadState === "error"
            ? "Could not load memos. Select Refresh to try again." : empty}
        </div>
      ) : (
        <div className="job-list">
          {jobs.map((job) => (
            <article className="job-card paper" key={job.id}>
              <div>
                <span className={`status ${job.status}`}>
                  {{ queued: "Queued", acked: "Printed", printed: "Printed", failed: "Failed" }[job.status] ?? job.status}
                </span>
                <time dateTime={job.createdAt}>{new Date(job.createdAt).toLocaleString()}</time>
              </div>
              {job.document.lines?.map((line, index) => (
                <p key={index} className={`preview-line size-${line.fontSize} ${line.bold ? "is-bold" : ""} align-${line.align}`}>
                  {line.text || " "}
                </p>
              ))}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
