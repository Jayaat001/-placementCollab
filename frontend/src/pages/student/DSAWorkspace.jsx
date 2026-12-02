import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDashed,
  Cloud,
  CloudOff,
  Code2,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Info,
  RotateCcw,
  Save,
  SearchX,
} from "lucide-react";
import { DifficultyBadge, StatusBadge } from "../../components/Badges";
import ConfirmDialog from "../../components/ConfirmDialog";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import FilterDropdown from "../../components/FilterDropdown";
import { Skeleton } from "../../components/Spinner";
import Tabs from "../../components/Tabs";
import { toast } from "../../components/Toast";
import ConsolePanel from "../../components/dsa/ConsolePanel";
import useApi from "../../hooks/useApi";
import { toggleBookmark } from "../../services/bookmarkService";
import { deleteCode, getCode, getQuestion, getQuestions, saveCode, updateProgress } from "../../services/dsaService";
import { CODE_LANGUAGES, LANGUAGE_VALUES, isRunnable, languageLabel, starterTemplate } from "../../utils/codeTemplates";
import { relativeTime } from "../../utils/dates";
import { runJavaScript } from "../../utils/jsRunner";
import { STORAGE_KEYS, readJSON, writeJSON } from "../../utils/storage";

// The editor (CodeMirror + language packs) is its own chunk so the DSA list pages stay light.
const CodeEditor = lazy(() => import("../../components/dsa/CodeEditor"));

const AUTOSAVE_MS = 1500;
const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent || "");

function EditorFallback() {
  return (
    <div className="space-y-2.5 p-4" role="status" aria-label="Loading editor">
      {["w-[70%]", "w-[45%]", "w-[85%]", "w-[60%]", "w-[35%]", "w-[75%]"].map((w) => (
        <Skeleton key={w} className={`h-3.5 ${w}`} />
      ))}
    </div>
  );
}

function SaveIndicator({ state, onRetry, tick }) {
  void tick; // re-render every 30s so "just now" ages
  if (state.kind === "saving")
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-subtle">
        <Cloud aria-hidden="true" size={14} className="animate-pulse" /> Saving…
      </span>
    );
  if (state.kind === "error")
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600">
        <CloudOff aria-hidden="true" size={14} /> Couldn't save
        <button type="button" className="link text-xs" onClick={onRetry}>
          Retry
        </button>
      </span>
    );
  if (state.kind === "dirty")
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-amber-500" /> Unsaved changes
      </span>
    );
  if (state.kind === "saved")
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
        <CheckCircle2 aria-hidden="true" size={14} /> Saved · {relativeTime(state.at) || "just now"}
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-subtle">
      <FileText aria-hidden="true" size={14} /> Starter template
    </span>
  );
}

function ProblemPanel({ question, slug, prev, next, index, total, onStatus, statusBusy, onBookmark, bookmarkBusy }) {
  const [showSolution, setShowSolution] = useState(false);
  const status = question.status || "Not Started";
  const tags = Array.isArray(question.tags) ? question.tags : [];
  const isLeetCode = /leetcode\.com/i.test(question.problemLink || "");
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b border-line px-5 pb-4 pt-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="eyebrow mb-1">{question.topic?.topicName || "DSA practice"}</p>
            <h1 className="text-xl font-semibold tracking-heading text-ink sm:text-[22px]">{question.title}</h1>
          </div>
          <button
            type="button"
            className={`btn-icon -mr-2 ${question.bookmarked ? "text-primary" : ""}`}
            onClick={onBookmark}
            disabled={bookmarkBusy}
            aria-pressed={!!question.bookmarked}
            aria-label={question.bookmarked ? `Remove bookmark: ${question.title}` : `Bookmark: ${question.title}`}
            title={question.bookmarked ? "Bookmarked" : "Bookmark"}
          >
            {question.bookmarked ? <BookmarkCheck aria-hidden="true" size={18} /> : <Bookmark aria-hidden="true" size={18} />}
          </button>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <DifficultyBadge difficulty={question.difficulty} />
          <StatusBadge status={status} />
          {tags.map((t) => (
            <span key={t} className="chip">
              {t}
            </span>
          ))}
        </div>
      </div>

      <div className="scrollbar-thin min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
        <div className="whitespace-pre-line text-[15px] leading-7 text-ink-muted">{question.description || "No description has been added for this problem yet."}</div>

        <div className="flex flex-wrap gap-2">
          {question.problemLink && (
            <a href={question.problemLink} target="_blank" rel="noreferrer noopener" className="btn-secondary btn-sm">
              <ExternalLink aria-hidden="true" size={13} /> {isLeetCode ? "Open on LeetCode" : "Open problem page"}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
          {question.solution && (
            <button type="button" className="btn-ghost btn-sm" aria-expanded={showSolution} onClick={() => setShowSolution((s) => !s)}>
              {showSolution ? <EyeOff aria-hidden="true" size={13} /> : <Eye aria-hidden="true" size={13} />}
              {showSolution ? "Hide solution" : "Show solution"}
            </button>
          )}
        </div>
        {showSolution && question.solution && (
          <div className="rounded-xl border border-line bg-slate-50 p-4">
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-subtle">Reference solution</p>
            <pre className="whitespace-pre-wrap break-words font-mono text-[13px] leading-relaxed text-ink">{question.solution}</pre>
          </div>
        )}

        <div className="panel-muted p-4">
          <p className="text-sm font-semibold text-ink">Your progress</p>
          <p className="mt-0.5 text-xs text-ink-subtle">Mark the question once you're happy with your solution.</p>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Question status">
            <button type="button" className={status === "Attempted" ? "btn-soft btn-sm" : "btn-secondary btn-sm"} aria-pressed={status === "Attempted"} onClick={() => onStatus("Attempted")} disabled={statusBusy}>
              <CircleDashed aria-hidden="true" size={13} /> Mark attempted
            </button>
            <button
              type="button"
              className={status === "Solved" ? "btn-sm btn bg-emerald-600 text-white hover:bg-emerald-700" : "btn-secondary btn-sm"}
              aria-pressed={status === "Solved"}
              onClick={() => onStatus(status === "Solved" ? "Attempted" : "Solved")}
              disabled={statusBusy}
            >
              <CheckCircle2 aria-hidden="true" size={13} /> {status === "Solved" ? "Solved" : "Mark solved"}
            </button>
          </div>
        </div>
      </div>

      <nav className="flex items-center justify-between gap-2 border-t border-line px-5 py-3" aria-label="Questions in this topic">
        {prev ? (
          <Link to={`/student/dsa/${slug}/${prev._id}`} className="btn-ghost btn-sm min-w-0" aria-label={`Previous question: ${prev.title}`}>
            <ChevronLeft aria-hidden="true" size={15} /> <span className="truncate">Previous</span>
          </Link>
        ) : (
          <span />
        )}
        {total > 0 && index >= 0 && (
          <span className="text-xs tabular-nums text-ink-subtle">
            {index + 1} / {total}
          </span>
        )}
        {next ? (
          <Link to={`/student/dsa/${slug}/${next._id}`} className="btn-ghost btn-sm min-w-0" aria-label={`Next question: ${next.title}`}>
            <span className="truncate">Next</span> <ChevronRight aria-hidden="true" size={15} />
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}

function Workspace({ autosaveDelay = AUTOSAVE_MS }) {
  const { slug, questionId } = useParams();
  const questionQ = useApi(() => getQuestion(questionId), [questionId]);
  const draftsQ = useApi(() => getCode(questionId), [questionId]);
  const question = questionQ.data;
  const topicId = question?.topic?._id;
  const siblingsQ = useApi(() => getQuestions({ topic: topicId, limit: 100 }), [topicId], { skip: !topicId });

  const [tab, setTab] = useState("problem"); // small screens: read the problem first
  const [chosenLang, setChosenLang] = useState(null);
  const [edits, setEdits] = useState({}); // lang → { code, saved, server }
  const [saveStates, setSaveStates] = useState({}); // lang → { kind, at?, message? }
  const [run, setRun] = useState(null);
  const [running, setRunning] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);
  const [bookmarkBusy, setBookmarkBusy] = useState(false);
  const [tick, setTick] = useState(0);
  const timers = useRef({});
  const latest = useRef({}); // lang → latest code typed (sync, for timers/flush)
  const savingRef = useRef({});

  const serverDrafts = Array.isArray(draftsQ.data) ? draftsQ.data : [];
  const serverDraft = (lang) => serverDrafts.find((d) => d && d.language === lang);
  const template = (lang) => starterTemplate(lang, question?.title);

  const defaultLang = (() => {
    const withCode = serverDrafts
      .filter((d) => d && LANGUAGE_VALUES.includes(d.language) && d.code)
      .sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0))[0];
    if (withCode) return withCode.language;
    const pref = readJSON(STORAGE_KEYS.dsaLanguage, "javascript");
    return LANGUAGE_VALUES.includes(pref) ? pref : "javascript";
  })();
  const language = chosenLang || defaultLang;

  const savedFor = (lang) => edits[lang]?.saved ?? serverDraft(lang)?.code ?? template(lang);
  const codeFor = (lang) => edits[lang]?.code ?? serverDraft(lang)?.code ?? template(lang);
  const hasServerFor = (lang) => edits[lang]?.server ?? !!serverDraft(lang);

  const code = codeFor(language);
  const dirty = code !== savedFor(language);
  const saveState = saveStates[language] || (hasServerFor(language) ? { kind: "saved", at: serverDraft(language)?.updatedAt } : { kind: "idle" });
  const indicator = saveState.kind === "saving" || saveState.kind === "error" ? saveState : dirty ? { kind: "dirty" } : saveState;

  const markAttempted = useCallback(() => {
    questionQ.setData((q) => (q && (q.status || "Not Started") === "Not Started" ? { ...q, status: "Attempted", hasCode: true } : q ? { ...q, hasCode: true } : q));
  }, [questionQ]);

  const doSave = useCallback(
    async (lang) => {
      clearTimeout(timers.current[lang]);
      timers.current[lang] = null;
      const body = latest.current[lang];
      if (body === undefined) return;
      if (savingRef.current[lang]) {
        // a save is in flight; try again shortly with the newest code
        timers.current[lang] = setTimeout(() => doSaveRef.current(lang), 300);
        return;
      }
      savingRef.current[lang] = true;
      setSaveStates((s) => ({ ...s, [lang]: { kind: "saving" } }));
      try {
        const res = await saveCode(questionId, { language: lang, code: body });
        setEdits((e) => ({ ...e, [lang]: { code: e[lang]?.code ?? body, saved: body, server: true } }));
        setSaveStates((s) => ({ ...s, [lang]: { kind: "saved", at: res?.updatedAt || new Date().toISOString() } }));
        // The server only moves Not Started → Attempted for non-blank code
        if (String(body).trim()) markAttempted();
      } catch (err) {
        setSaveStates((s) => ({ ...s, [lang]: { kind: "error", message: err?.message || "Couldn't save" } }));
      } finally {
        savingRef.current[lang] = false;
      }
    },
    [questionId, markAttempted]
  );
  const doSaveRef = useRef(doSave);
  useEffect(() => {
    doSaveRef.current = doSave;
  });

  const onChange = (value) => {
    const lang = language;
    latest.current[lang] = value;
    setEdits((e) => ({ ...e, [lang]: { code: value, saved: e[lang]?.saved ?? savedFor(lang), server: e[lang]?.server ?? hasServerFor(lang) } }));
    if (saveStates[lang]?.kind === "error") setSaveStates((s) => ({ ...s, [lang]: { kind: "dirty" } }));
    clearTimeout(timers.current[lang]);
    timers.current[lang] = setTimeout(() => doSaveRef.current(lang), autosaveDelay);
  };

  const saveCurrent = () => {
    if (latest.current[language] === undefined) latest.current[language] = code;
    if (code === savedFor(language) && hasServerFor(language)) {
      toast.success("All changes saved");
      return;
    }
    doSave(language);
  };
  const saveCurrentRef = useRef(saveCurrent);
  const runRef = useRef(null);
  useEffect(() => {
    saveCurrentRef.current = saveCurrent;
  });

  // Ctrl/Cmd+S saves, Ctrl/Cmd+Enter runs (JavaScript)
  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === "s") {
        e.preventDefault();
        saveCurrentRef.current();
      } else if (k === "enter") {
        e.preventDefault();
        runRef.current?.();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // Keep "Saved · 2 minutes ago" fresh
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 30000);
    return () => clearInterval(t);
  }, []);

  // Flush pending edits when leaving the page (navigation or another question)
  useEffect(() => {
    const pending = timers.current;
    const flushRef = { latest: latest.current };
    return () => {
      Object.keys(pending).forEach((lang) => {
        if (pending[lang]) {
          clearTimeout(pending[lang]);
          pending[lang] = null;
          const body = flushRef.latest[lang];
          if (body !== undefined) saveCode(questionId, { language: lang, code: body }).catch(() => {});
        }
      });
    };
  }, [questionId]);

  // Warn before closing the tab with unsaved code
  useEffect(() => {
    if (!dirty) return undefined;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const switchLanguage = (lang) => {
    if (lang === language) return;
    if (code !== savedFor(language)) {
      latest.current[language] = code;
      doSave(language);
    }
    setChosenLang(lang);
    setRun(null);
    writeJSON(STORAGE_KEYS.dsaLanguage, lang);
  };

  const reset = async () => {
    const lang = language;
    setResetting(true);
    clearTimeout(timers.current[lang]);
    timers.current[lang] = null;
    try {
      await deleteCode(questionId, lang);
      const t = template(lang);
      latest.current[lang] = undefined;
      setEdits((e) => ({ ...e, [lang]: { code: t, saved: t, server: false } }));
      setSaveStates((s) => ({ ...s, [lang]: { kind: "idle" } }));
      setRun(null);
      setConfirmReset(false);
      toast.success(`${languageLabel(lang)} code reset to the starter template`);
    } catch (err) {
      toast.error(err.message || "Couldn't reset your code");
    } finally {
      setResetting(false);
    }
  };

  const runnable = isRunnable(language);
  const runDisabledReason = runnable ? "" : `Running ${languageLabel(language)} isn't supported in the browser — your code is saved`;
  const runCode = async () => {
    if (!runnable || running) return;
    setRunning(true);
    try {
      setRun(await runJavaScript(code));
    } finally {
      setRunning(false);
    }
  };
  useEffect(() => {
    runRef.current = runCode;
  });

  const setStatus = async (status) => {
    const prev = question.status;
    questionQ.setData((q) => ({ ...q, status }));
    setStatusBusy(true);
    try {
      await updateProgress(question._id, status);
      toast.success(`Marked as ${status}`);
    } catch (err) {
      questionQ.setData((q) => ({ ...q, status: prev }));
      toast.error(err.message);
    } finally {
      setStatusBusy(false);
    }
  };

  const onBookmark = async () => {
    setBookmarkBusy(true);
    try {
      const res = await toggleBookmark("dsa", question._id);
      const bookmarked = typeof res?.bookmarked === "boolean" ? res.bookmarked : !question.bookmarked;
      questionQ.setData((q) => ({ ...q, bookmarked }));
      toast.success(bookmarked ? "Bookmarked" : "Bookmark removed");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBookmarkBusy(false);
    }
  };

  const topicLink = `/student/dsa/${slug}`;

  if (questionQ.loading && !question) {
    return (
      <div className="space-y-4" role="status" aria-label="Loading question">
        <Skeleton className="h-4 w-40" />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card space-y-3 p-5">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-5/6" />
          </div>
          <Skeleton className="h-[420px] rounded-card" />
        </div>
      </div>
    );
  }
  if (questionQ.error) {
    return questionQ.error.status === 404 ? (
      <EmptyState
        icon={SearchX}
        title="Question not found"
        description="It may have been removed or the link is incorrect."
        action={
          <Link to={topicLink} className="btn-primary">
            Back to the topic
          </Link>
        }
      />
    ) : (
      <ErrorState message={questionQ.error.message} onRetry={questionQ.refetch} />
    );
  }
  if (!question) return null;

  const siblings = siblingsQ.data?.items || [];
  const idx = siblings.findIndex((s) => s._id === question._id);
  const prev = idx > 0 ? siblings[idx - 1] : null;
  const next = idx >= 0 && idx < siblings.length - 1 ? siblings[idx + 1] : null;
  const draftsLoading = draftsQ.loading && !draftsQ.data;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to={topicLink} className="link inline-flex items-center gap-1 text-sm">
          <ArrowLeft aria-hidden="true" size={15} /> {question.topic?.topicName || "All questions"}
        </Link>
        <p className="hidden items-center gap-3 text-xs text-ink-subtle sm:flex">
          <span>
            <span className="kbd">{isMac ? "⌘" : "Ctrl"}</span> <span className="kbd">S</span> save
          </span>
          {runnable && (
            <span>
              <span className="kbd">{isMac ? "⌘" : "Ctrl"}</span> <span className="kbd">Enter</span> run
            </span>
          )}
        </p>
      </div>

      <Tabs
        variant="segmented"
        label="Workspace panels"
        className="lg:hidden"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "problem", label: "Problem", icon: FileText },
          { value: "code", label: "Code", icon: Code2 },
        ]}
      />

      <div className="grid gap-4 lg:h-[calc(100vh-11.5rem)] lg:min-h-[600px] lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <section className={`card min-h-0 flex-col overflow-hidden ${tab === "problem" ? "flex" : "hidden"} lg:flex`} aria-label="Problem">
          <ProblemPanel
            question={question}
            slug={slug}
            prev={prev}
            next={next}
            index={idx}
            total={siblings.length}
            onStatus={setStatus}
            statusBusy={statusBusy}
            onBookmark={onBookmark}
            bookmarkBusy={bookmarkBusy}
          />
        </section>

        <section className={`min-h-0 flex-col gap-3 ${tab === "code" ? "flex" : "hidden"} lg:flex`} aria-label="Code">
          <div className="card flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
              <div className="flex items-center gap-3">
                <FilterDropdown
                  label="Language"
                  hideLabel
                  value={language}
                  onChange={switchLanguage}
                  options={CODE_LANGUAGES.map((l) => ({ value: l.value, label: l.label }))}
                  className="w-36 [&_select]:py-1.5 [&_select]:text-[13px]"
                />
                <span aria-live="polite" className="min-w-0">
                  {draftsLoading ? <span className="text-xs text-ink-subtle">Loading your code…</span> : <SaveIndicator state={indicator} onRetry={() => doSave(language)} tick={tick} />}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" className="btn-ghost btn-sm" onClick={() => setConfirmReset(true)} disabled={draftsLoading || resetting}>
                  <RotateCcw aria-hidden="true" size={13} /> Reset to template
                </button>
                <button type="button" className="btn-secondary btn-sm" onClick={saveCurrent} disabled={draftsLoading || indicator.kind === "saving"}>
                  <Save aria-hidden="true" size={13} /> Save
                </button>
              </div>
            </div>
            {draftsQ.error && (
              <p className="flex items-center gap-2 border-b border-red-100 bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">
                <AlertCircle aria-hidden="true" size={14} /> Couldn't load your saved code — you're seeing the starter template.
                <button type="button" className="link text-xs" onClick={draftsQ.refetch}>
                  Retry
                </button>
              </p>
            )}
            <div className="relative min-h-[340px] flex-1 overflow-hidden">
              {draftsLoading ? (
                <EditorFallback />
              ) : (
                <Suspense fallback={<EditorFallback />}>
                  <div className="absolute inset-0 overflow-auto">
                    <CodeEditor key={language} value={code} onChange={onChange} language={language} ariaLabel={`${languageLabel(language)} code editor`} />
                  </div>
                </Suspense>
              )}
            </div>
            <p className="border-t border-line bg-slate-50/70 px-3 py-1.5 text-[11px] text-ink-subtle">Tip: press Esc, then Tab, to move focus out of the editor.</p>
          </div>

          <ConsolePanel className="h-52 shrink-0 lg:h-56" run={run} running={running} onRun={runCode} onClear={() => setRun(null)} runDisabledReason={runDisabledReason} />

          <p className="flex items-start gap-2 text-xs text-ink-subtle">
            <Info aria-hidden="true" size={14} className="mt-px shrink-0" />
            Code is saved to your account. It isn't graded against hidden tests.{runnable ? " JavaScript runs only in your browser, in an isolated worker with a 3-second limit." : ""}
          </p>
        </section>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title={`Reset your ${languageLabel(language)} code?`}
        message="Your saved draft for this language will be deleted and replaced with the starter template. Drafts in other languages are kept."
        confirmLabel="Reset code"
        loading={resetting}
        onConfirm={reset}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}

/** /student/dsa/:slug/:questionId — problem + code editor split view. Remounts per question. */
export default function DSAWorkspace(props) {
  const { questionId } = useParams();
  return <Workspace key={questionId} {...props} />;
}
