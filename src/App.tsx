import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

/* -------------------------------------------------------------------------- */
/*  Config                                                                    */
/* -------------------------------------------------------------------------- */

type CaseItem = { id: string; title: string };

// Add new cases here. They appear in the dropdown and in the random pool.
const CASES: CaseItem[] = [
  { id: "case_1", title: "Case 1" },
  { id: "case_2", title: "Case 2" },
  { id: "case_3", title: "Case 3" },
];

const RANDOM_VALUE = "random";
const STORAGE_KEY = "murdle-session-v1";
const NAME_COUNT = 4;
const CHARACTER_IDS = ["character_1", "character_2", "character_3", "character_4"] as const;

type CharacterId = (typeof CHARACTER_IDS)[number];
type Assignment = Record<CharacterId, string>;
type Screen = "intro" | "summary" | "play";

type Session = {
  screen: Screen;
  names: string[]; // names in the order the user typed them
  caseChoice: string; // "random" or a case id
  assignment: Assignment | null; // locked, shuffled mapping
  caseId: string | null; // locked case
};

const EMPTY_SESSION: Session = {
  screen: "intro",
  names: Array(NAME_COUNT).fill(""),
  caseChoice: RANDOM_VALUE,
  assignment: null,
  caseId: null,
};

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

// Fisher-Yates shuffle (returns a new array)
function shuffle<T>(input: T[]): T[] {
  const arr = [...input];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function loadSession(): Session {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_SESSION;
    const data = JSON.parse(raw) as Partial<Session>;
    const names =
      Array.isArray(data.names) && data.names.length === NAME_COUNT
        ? data.names.map((n) => String(n))
        : EMPTY_SESSION.names;
    const validScreens: Screen[] = ["intro", "summary", "play"];
    const screen = validScreens.includes(data.screen as Screen) ? (data.screen as Screen) : "intro";
    const hasGame = !!data.assignment && !!data.caseId && CASES.some((c) => c.id === data.caseId);
    return {
      screen: hasGame ? screen : "intro",
      names,
      caseChoice: typeof data.caseChoice === "string" ? data.caseChoice : RANDOM_VALUE,
      assignment: hasGame ? (data.assignment as Assignment) : null,
      caseId: hasGame ? (data.caseId as string) : null,
    };
  } catch {
    return EMPTY_SESSION;
  }
}

function saveSession(session: Session) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    /* storage can be blocked; the app still works without it */
  }
}

function getCaseTitle(caseId: string | null): string {
  return CASES.find((c) => c.id === caseId)?.title ?? "";
}

type ValidationResult = { message: string | null; trimmed: string[] };

function validateNames(names: string[]): ValidationResult {
  const trimmed = names.map((n) => n.trim());
  if (trimmed.some((n) => n === "")) {
    return { message: "Please write all 4 names.", trimmed };
  }
  const lower = trimmed.map((n) => n.toLowerCase());
  if (new Set(lower).size !== lower.length) {
    return { message: "Please use 4 different names.", trimmed };
  }
  return { message: null, trimmed };
}

/* -------------------------------------------------------------------------- */
/*  Shared UI                                                                 */
/* -------------------------------------------------------------------------- */

const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7a1f2b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fbf8f1]";

function PrimaryButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { className = "", ...rest } = props;
  return (
    <button
      {...rest}
      className={`inline-flex min-h-12 items-center justify-center rounded-md bg-[#7a1f2b] px-8 py-3 text-base font-semibold tracking-wide text-white transition-colors hover:bg-[#631924] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 ${focusRing} ${className}`}
    />
  );
}

function SecondaryButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { className = "", ...rest } = props;
  return (
    <button
      {...rest}
      className={`inline-flex min-h-12 items-center justify-center rounded-md border border-slate-400 bg-transparent px-8 py-3 text-base font-semibold tracking-wide text-slate-800 transition-colors hover:border-[#7a1f2b] hover:text-[#7a1f2b] ${focusRing} ${className}`}
    />
  );
}

// A sheet of notebook paper: ruled lines and a burgundy margin line.
function Notebook({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative mx-auto w-full max-w-xl overflow-hidden rounded-lg border border-slate-300 bg-[#fbf8f1] shadow-sm">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "repeating-linear-gradient(to bottom, transparent 0, transparent 31px, rgba(71,85,105,0.10) 31px, rgba(71,85,105,0.10) 32px)",
        }}
      />
      <div aria-hidden="true" className="absolute inset-y-0 left-8 w-px bg-[#7a1f2b]/40 sm:left-10" />
      <div className="relative py-8 pl-14 pr-6 sm:py-10 sm:pl-20 sm:pr-10">{children}</div>
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/*  Screen 1: Intro                                                           */
/* -------------------------------------------------------------------------- */

function Intro({
  names,
  caseChoice,
  onNamesChange,
  onCaseChange,
  onStart,
}: {
  names: string[];
  caseChoice: string;
  onNamesChange: (names: string[]) => void;
  onCaseChange: (value: string) => void;
  onStart: () => void;
}) {
  const [touched, setTouched] = useState(false);
  const { message } = useMemo(() => validateNames(names), [names]);
  const showError = touched && message !== null;

  function updateName(index: number, value: string) {
    const next = [...names];
    next[index] = value;
    onNamesChange(next);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (message === null) onStart();
  }

  return (
    <Notebook>
      <h1 className="font-serif text-4xl font-bold leading-tight text-slate-900 sm:text-5xl">
        Solve the Mystery
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-slate-800">
        Write the names of the four students in this story.
      </p>
      <p className="mt-2 text-base leading-relaxed text-slate-600">
        The order does not matter. Roles are random in every game.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        {names.map((value, i) => (
          <div key={i}>
            <label htmlFor={`student-${i + 1}`} className="mb-1 block text-base font-semibold text-slate-800">
              Student {i + 1}
            </label>
            <input
              id={`student-${i + 1}`}
              type="text"
              required
              autoComplete="off"
              maxLength={30}
              placeholder="Name..."
              value={value}
              onChange={(e) => updateName(i, e.target.value)}
              onBlur={() => setTouched(true)}
              aria-invalid={showError && value.trim() === ""}
              aria-describedby={showError ? "names-error" : undefined}
              className={`w-full rounded-md border border-slate-300 bg-white/80 px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 ${focusRing} focus:border-[#7a1f2b]`}
            />
          </div>
        ))}

        <div>
          <label htmlFor="case-select" className="mb-1 block text-base font-semibold text-slate-800">
            Choose a case
          </label>
          <select
            id="case-select"
            value={caseChoice}
            onChange={(e) => onCaseChange(e.target.value)}
            className={`w-full rounded-md border border-slate-300 bg-white/80 px-4 py-3 text-base text-slate-900 ${focusRing} focus:border-[#7a1f2b]`}
          >
            <option value={RANDOM_VALUE}>Random</option>
            {CASES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>

        <div id="names-error" role="alert" aria-live="polite" className="min-h-6">
          {showError && <p className="text-base font-semibold text-[#7a1f2b]">{message}</p>}
        </div>

        <PrimaryButton type="submit" disabled={message !== null} className="w-full sm:w-auto">
          START
        </PrimaryButton>
      </form>
    </Notebook>
  );
}

/* -------------------------------------------------------------------------- */
/*  Screen 2: Summary                                                         */
/* -------------------------------------------------------------------------- */

function Summary({
  caseTitle,
  assignment,
  onEdit,
  onPlay,
}: {
  caseTitle: string;
  assignment: Assignment;
  onEdit: () => void;
  onPlay: () => void;
}) {
  return (
    <Notebook>
      <h1 className="font-serif text-4xl font-bold leading-tight text-slate-900 sm:text-5xl">Game Summary</h1>

      <p className="mt-6 text-xl text-slate-800">
        <span className="font-semibold">Case: </span>
        {caseTitle}
      </p>

      <dl className="mt-6 divide-y divide-slate-300 border-y border-slate-300">
        {CHARACTER_IDS.map((id, i) => (
          <div key={id} className="flex flex-wrap items-baseline gap-x-3 py-3 text-lg">
            <dt className="font-semibold text-slate-800">Character {i + 1}:</dt>
            <dd className="break-words text-[#7a1f2b]">{assignment[id]}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <SecondaryButton type="button" onClick={onEdit}>
          EDIT NAMES
        </SecondaryButton>
        <PrimaryButton type="button" onClick={onPlay}>
          PLAY
        </PrimaryButton>
      </div>
    </Notebook>
  );
}

/* -------------------------------------------------------------------------- */
/*  Screen 3: Placeholder                                                     */
/* -------------------------------------------------------------------------- */

function PlayPlaceholder({ caseTitle, onReset }: { caseTitle: string; onReset: () => void }) {
  return (
    <Notebook>
      <h1 className="font-serif text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">
        Ready to investigate {caseTitle}!
      </h1>
      <button
        type="button"
        onClick={onReset}
        className={`mt-8 rounded text-base text-slate-600 underline underline-offset-4 hover:text-[#7a1f2b] ${focusRing}`}
      >
        Start a new game
      </button>
    </Notebook>
  );
}

/* -------------------------------------------------------------------------- */
/*  App                                                                       */
/* -------------------------------------------------------------------------- */

export default function App() {
  const [session, setSession] = useState<Session>(loadSession);

  // Keep localStorage in sync so a page reload restores the same game.
  useEffect(() => {
    saveSession(session);
  }, [session]);

  function handleStart() {
    const { trimmed, message } = validateNames(session.names);
    if (message) return;

    // Randomly assign the 4 names to the fixed character ids.
    const shuffled = shuffle(trimmed);
    const assignment = CHARACTER_IDS.reduce((acc, id, i) => {
      acc[id] = shuffled[i];
      return acc;
    }, {} as Assignment);

    const caseId =
      session.caseChoice === RANDOM_VALUE || !CASES.some((c) => c.id === session.caseChoice)
        ? CASES[Math.floor(Math.random() * CASES.length)].id
        : session.caseChoice;

    setSession({ ...session, names: trimmed, assignment, caseId, screen: "summary" });
  }

  function handleEdit() {
    // Go back to the form. The names the user typed stay in the inputs.
    setSession({ ...session, assignment: null, caseId: null, screen: "intro" });
  }

  function handlePlay() {
    setSession({ ...session, screen: "play" });
  }

  function handleReset() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setSession(EMPTY_SESSION);
  }

  const caseTitle = getCaseTitle(session.caseId);

  return (
    <div className="min-h-screen bg-[#f4efe4] px-4 py-8 font-sans text-slate-800 sm:py-14">
      {session.screen === "intro" && (
        <Intro
          names={session.names}
          caseChoice={session.caseChoice}
          onNamesChange={(names) => setSession((s) => ({ ...s, names }))}
          onCaseChange={(caseChoice) => setSession((s) => ({ ...s, caseChoice }))}
          onStart={handleStart}
        />
      )}

      {session.screen === "summary" && session.assignment && (
        <Summary caseTitle={caseTitle} assignment={session.assignment} onEdit={handleEdit} onPlay={handlePlay} />
      )}

      {session.screen === "play" && <PlayPlaceholder caseTitle={caseTitle} onReset={handleReset} />}
    </div>
  );
}
