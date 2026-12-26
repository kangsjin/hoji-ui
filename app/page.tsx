"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import AuthStatus from "./auth-status";

type FontSize = "small" | "normal" | "large";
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
  id: string;
  document: MemoDocument;
  status: "queued" | "printed" | "failed";
  createdAt: string;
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
  const [view, setView] = useState<"write" | "queue" | "history">("write");
  const [message, setMessage] = useState("");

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
      setMessage("Enter at least one line of text.");
      return;
    }

    const newJob: Job = {
      id: crypto.randomUUID(),
      document,
      status: "queued",
      createdAt: new Date().toLocaleString("ko-KR"),
    };

    setJobs((current) => [newJob, ...current]);
    setMessage("Added to the print queue.");

    try {
      const response = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(document),
      });
      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }
    } catch {
      setMessage("Added locally, but could not connect to the Go server.");
    }

    setLines([emptyLine()]);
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
          className={view === "queue" ? "active" : ""}
          onClick={() => setView("queue")}
        >
          Print queue <b>{queuedJobs.length}</b>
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
                      <option value="small">Small</option>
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
            <button className="primary-button" onClick={submitJob}>
              Add to print queue <span>→</span>
            </button>
            {message && (
              <p className="message" role="status">
                {message}
              </p>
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
            <pre className="json-preview">
              {JSON.stringify(document, null, 2)}
            </pre>
          </div>
        </section>
      )}

      {view === "queue" && (
        <JobList
          title="Current print queue"
          jobs={queuedJobs}
          empty="There are no memos waiting to print."
        />
      )}
      {view === "history" && (
        <JobList
          title="Print history"
          jobs={historyJobs}
          empty="There is no print history yet."
        />
      )}
    </main>
  );
}

function JobList({
  title,
  jobs,
  empty,
}: {
  title: string;
  jobs: Job[];
  empty: string;
}) {
  return (
    <section className="list-panel">
      <div className="section-heading">
        <div>
          <p className="eyebrow">JOBS</p>
          <h2>{title}</h2>
        </div>
      </div>
      {jobs.length === 0 ? (
        <div className="empty">{empty}</div>
      ) : (
        <div className="job-list">
          {jobs.map((job) => (
            <article className="job-card" key={job.id}>
              <div>
                <span className={`status ${job.status}`}>
                  {job.status === "queued"
                    ? "Queued"
                    : job.status === "printed"
                    ? "Printed"
                    : "Failed"}
                </span>
                <time>{job.createdAt}</time>
              </div>
              <p>
                {job.document.lines
                  .map((line) => line.text)
                  .filter(Boolean)
                  .join(" / ")}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
