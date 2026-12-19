import React, { useState, useEffect } from 'react';
import {
  Search,
  FileText,
  Users,
  Shuffle,
  ArrowRight,
  Edit3,
  Play,
  AlertCircle,
  CheckCircle2,
  BookOpen,
  RotateCcw,
} from 'lucide-react';

/**
 * Configuration array for available mystery cases.
 * Easy to extend later by adding new objects with `id`, `label`, and `title`.
 */
const CASES_CONFIG = [
  { id: 'case_1', label: 'Case 1', title: 'Case 1' },
  { id: 'case_2', label: 'Case 2', title: 'Case 2' },
  { id: 'case_3', label: 'Case 3', title: 'Case 3' },
];

const STORAGE_KEY = 'classroom_mystery_setup_v1';

/**
 * Fisher-Yates Shuffle Algorithm
 * Returns a new shuffled copy of the input array without mutating it.
 */
function fisherYatesShuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Safely reads the saved game setup from localStorage.
 */
function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (err) {
    console.warn('Could not read saved mystery state:', err);
    return null;
  }
}

export default function App() {
  // Screen state: 'intro' | 'summary' | 'play'
  const [screen, setScreen] = useState('intro');

  // Form inputs (preserved when editing names)
  const [names, setNames] = useState(['', '', '', '']);
  const [selectedCaseOption, setSelectedCaseOption] = useState('random');

  // Validation error message shown on form submit / interaction
  const [errorMessage, setErrorMessage] = useState('');

  // Locked game assignment after clicking START
  const [assignment, setAssignment] = useState(null);

  // Hydrate state from localStorage on initial mount
  useEffect(() => {
    const saved = loadSavedState();
    if (saved) {
      if (Array.isArray(saved.names) && saved.names.length === 4) {
        setNames(saved.names);
      }
      if (saved.selectedCaseOption) {
        setSelectedCaseOption(saved.selectedCaseOption);
      }
      if (saved.assignment) {
        setAssignment(saved.assignment);
      }
      if (
        saved.screen === 'summary' ||
        saved.screen === 'play' ||
        saved.screen === 'intro'
      ) {
        // Only restore summary/play if an assignment exists
        if (saved.screen !== 'intro' && saved.assignment) {
          setScreen(saved.screen);
        } else {
          setScreen('intro');
        }
      }
    }
  }, []);

  // Persist changes to localStorage
  const persistState = (nextState) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch (err) {
      console.warn('Could not save mystery state:', err);
    }
  };

  /**
   * Validates the 4 student names:
   * - Trims whitespace
   * - Checks none are empty
   * - Checks all 4 are unique (case-insensitive)
   */
  const validateNames = (rawNames) => {
    const trimmed = rawNames.map((n) => n.trim());

    if (trimmed.some((n) => n.length === 0)) {
      return { valid: false, error: 'Please write all 4 names.', trimmed };
    }

    const lowerSet = new Set(trimmed.map((n) => n.toLowerCase()));
    if (lowerSet.size !== 4) {
      return { valid: false, error: 'Please use 4 different names.', trimmed };
    }

    return { valid: true, error: '', trimmed };
  };

  // Live validation status for subtle UI feedback
  const liveValidation = validateNames(names);

  // Update individual student input field
  const handleNameChange = (index, value) => {
    const updated = [...names];
    updated[index] = value;
    setNames(updated);
    if (errorMessage) {
      setErrorMessage('');
    }
  };

  // Handle Screen 1 -> Screen 2 (START button)
  const handleStart = (e) => {
    e.preventDefault();

    const { valid, error, trimmed } = validateNames(names);
    if (!valid) {
      setErrorMessage(error);
      return;
    }

    // Shuffle the 4 entered names using Fisher-Yates
    const shuffledNames = fisherYatesShuffle(trimmed);

    // Map shuffled names to fixed internal IDs (without revealing secret roles)
    const characterMap = {
      character_1: shuffledNames[0],
      character_2: shuffledNames[1],
      character_3: shuffledNames[2],
      character_4: shuffledNames[3],
    };

    // Determine the case (random or chosen)
    let chosenCase;
    if (selectedCaseOption === 'random') {
      const randomIndex = Math.floor(Math.random() * CASES_CONFIG.length);
      chosenCase = CASES_CONFIG[randomIndex];
    } else {
      chosenCase =
        CASES_CONFIG.find((c) => c.id === selectedCaseOption) ||
        CASES_CONFIG[0];
    }

    const newAssignment = {
      caseId: chosenCase.id,
      caseName: chosenCase.title,
      wasRandomCase: selectedCaseOption === 'random',
      characters: characterMap,
      createdAt: new Date().toISOString(),
    };

    setNames(trimmed);
    setAssignment(newAssignment);
    setErrorMessage('');
    setScreen('summary');

    persistState({
      screen: 'summary',
      names: trimmed,
      selectedCaseOption,
      assignment: newAssignment,
    });
  };

  // Handle Screen 2 -> Screen 1 (EDIT NAMES button)
  const handleEditNames = () => {
    setScreen('intro');
    setErrorMessage('');
    persistState({
      screen: 'intro',
      names,
      selectedCaseOption,
      assignment,
    });
  };

  // Handle Screen 2 -> Screen 3 (PLAY button)
  const handlePlay = () => {
    setScreen('play');
    persistState({
      screen: 'play',
      names,
      selectedCaseOption,
      assignment,
    });
  };

  // Optional helper on the placeholder screen to start a brand new game
  const handleResetGame = () => {
    const emptyNames = ['', '', '', ''];
    setNames(emptyNames);
    setSelectedCaseOption('random');
    setAssignment(null);
    setErrorMessage('');
    setScreen('intro');
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      console.warn('Could not clear saved state:', err);
    }
  };

  // Render content based on current screen (switch/case navigation)
  const renderScreen = () => {
    switch (screen) {
      case 'summary':
        return (
          <div className="space-y-6">
            {/* Header */}
            <div className="text-center border-b border-stone-200 pb-5">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-slate-900 text-amber-50 mb-3 shadow-sm">
                <FileText className="w-6 h-6" />
              </div>
              <h1 className="text-3xl font-serif font-bold text-slate-900 tracking-tight">
                Game Summary
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Check the case and the students before you begin.
              </p>
            </div>

            {/* Case Block */}
            <div className="bg-amber-50/70 border border-stone-300/80 rounded-xl p-4 sm:p-5 flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-[#7a1f32] text-white flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Selected Mystery
                </p>
                <p className="text-xl font-serif font-bold text-slate-900">
                  Case: {assignment?.caseName}
                </p>
              </div>
            </div>

            {/* Character List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#7a1f32]" />
                  Characters
                </h2>
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <Shuffle className="w-3.5 h-3.5" />
                  Random order locked
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[1, 2, 3, 4].map((num) => {
                  const key = `character_${num}`;
                  const assignedName = assignment?.characters?.[key] || '';
                  return (
                    <div
                      key={key}
                      className="bg-white border border-stone-200 rounded-xl px-4 py-3.5 shadow-sm flex items-center gap-3"
                    >
                      <span className="w-7 h-7 rounded-full bg-slate-100 border border-stone-200 text-slate-700 text-xs font-bold flex items-center justify-center shrink-0">
                        {num}
                      </span>
                      <div className="min-w-0">
                        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 block">
                          Character {num}:
                        </span>
                        <span className="text-base font-bold text-slate-900 truncate block">
                          {assignedName}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-3 flex flex-col-reverse sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleEditNames}
                className="w-full sm:w-auto flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl border border-stone-300 bg-white text-slate-800 font-semibold text-sm hover:bg-stone-50 hover:border-stone-400 active:scale-[0.99] transition cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
                EDIT NAMES
              </button>

              <button
                type="button"
                onClick={handlePlay}
                className="w-full sm:w-auto flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-slate-900 text-white font-semibold text-sm shadow-md hover:bg-[#7a1f32] active:scale-[0.99] transition cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                PLAY
              </button>
            </div>
          </div>
        );

      case 'play':
        return (
          <div className="text-center py-6 sm:py-10 space-y-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-50 border-2 border-emerald-200 text-emerald-700 mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#7a1f32]">
                Case File Opened
              </p>
              <h1 className="text-3xl font-serif font-bold text-slate-900">
                Ready to investigate {assignment?.caseName}!
              </h1>
              <p className="text-slate-600 text-sm max-w-md mx-auto">
                All four student roles are secretly locked in your notebook.
                The game board will appear here next.
              </p>
            </div>

            <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 max-w-sm mx-auto text-left space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Active Suspects
              </p>
              {[1, 2, 3, 4].map((num) => (
                <div
                  key={num}
                  className="flex items-center justify-between text-sm py-1 border-b border-stone-200/70 last:border-b-0"
                >
                  <span className="text-slate-500 font-medium">
                    Character {num}:
                  </span>
                  <span className="font-bold text-slate-900">
                    {assignment?.characters?.[`character_${num}`]}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleEditNames}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-stone-300 bg-white text-slate-700 font-semibold text-sm hover:bg-stone-50 transition cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
                Back to Setup
              </button>
              <button
                type="button"
                onClick={handleResetGame}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800 transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                New Game
              </button>
            </div>
          </div>
        );

      case 'intro':
      default:
        return (
          <form onSubmit={handleStart} noValidate className="space-y-6">
            {/* Title & Intro */}
            <div className="text-center border-b border-stone-200 pb-5">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-slate-900 text-amber-50 mb-3 shadow-sm">
                <Search className="w-6 h-6" />
              </div>
              <h1 className="text-3xl font-serif font-bold text-slate-900 tracking-tight">
                Solve the Mystery
              </h1>
              <p className="text-slate-700 text-base mt-1.5">
                Write the names of the four students in this story.
              </p>
              <p className="text-xs text-slate-500 mt-2 inline-flex items-center gap-1.5 bg-stone-100 border border-stone-200 px-3 py-1 rounded-full">
                <Shuffle className="w-3.5 h-3.5 text-[#7a1f32]" />
                The order does not matter. Roles are random in every game.
              </p>
            </div>

            {/* 4 Required Student Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {names.map((name, idx) => (
                <div key={idx} className="space-y-1.5">
                  <label
                    htmlFor={`student-${idx + 1}`}
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Student {idx + 1}
                  </label>
                  <input
                    id={`student-${idx + 1}`}
                    type="text"
                    required
                    value={name}
                    onChange={(e) => handleNameChange(idx, e.target.value)}
                    placeholder="Name..."
                    autoComplete="off"
                    className="w-full px-4 py-3 rounded-xl bg-white border border-stone-300 text-slate-900 placeholder-stone-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900 transition"
                  />
                </div>
              ))}
            </div>

            {/* Case Selector */}
            <div className="space-y-1.5 pt-1">
              <label
                htmlFor="case-selector"
                className="block text-sm font-semibold text-slate-800"
              >
                Choose a case
              </label>
              <select
                id="case-selector"
                value={selectedCaseOption}
                onChange={(e) => setSelectedCaseOption(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-white border border-stone-300 text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-900 transition cursor-pointer"
              >
                <option value="random">Random</option>
                {CASES_CONFIG.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Validation Error Box */}
            {errorMessage && (
              <div
                role="alert"
                className="flex items-center gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium"
              >
                <AlertCircle className="w-5 h-5 shrink-0 text-[#7a1f32]" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Main Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                className={`w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-base shadow-md transition cursor-pointer ${
                  liveValidation.valid
                    ? 'bg-slate-900 text-white hover:bg-[#7a1f32] active:scale-[0.99]'
                    : 'bg-slate-300 text-slate-600 hover:bg-slate-400'
                }`}
              >
                START
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </form>
        );
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#f7f4ec] text-slate-900 flex flex-col items-center justify-center p-4 sm:p-6 md:p-8 selection:bg-[#7a1f32] selection:text-white">
      {/* Subtle Detective Notebook Top Bar */}
      <div className="w-full max-w-xl mb-4 flex items-center justify-between px-1 text-xs font-semibold uppercase tracking-widest text-slate-500">
        <span className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#7a1f32]" />
          Detective Notebook
        </span>
        <span>
          {screen === 'intro' && 'Step 1 of 2'}
          {screen === 'summary' && 'Step 2 of 2'}
          {screen === 'play' && 'Ready'}
        </span>
      </div>

      {/* Main Notebook Card */}
      <main className="w-full max-w-xl bg-[#fffdf8] border border-stone-300 rounded-2xl shadow-[0_12px_40px_rgba(15,23,42,0.08)] overflow-hidden">
        {/* Accent Top Strip */}
        <div className="h-1.5 w-full bg-gradient-to-r from-slate-900 via-[#7a1f32] to-slate-900" />
        <div className="p-6 sm:p-8">{renderScreen()}</div>
      </main>
    </div>
  );
}