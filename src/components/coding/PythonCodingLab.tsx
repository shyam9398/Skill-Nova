import React, { useState, useEffect, useRef, useCallback } from 'react';
import Editor from '@monaco-editor/react';
import {
  Play, Square, RotateCcw, Trash2, Save, Send, Code2,
  Terminal, Sparkles, CheckCircle2, AlertCircle,
  Loader2, Edit3, FolderOpen, Plus, X, Download, ChevronDown,
  FileCode2, FileText
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { dataService } from '../../services/dataService';
import type { StudentSavedCode } from '../../types';
import {
  buildDownloadFilename,
  downloadPythonCodeFile,
  type PythonDownloadExtension
} from '../../utils/pythonDownload';

interface PythonCodingLabProps {
  courseId: string;
  courseTitle: string;
  initialCode?: string;
  practicalId?: string;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STARTER_SNIPPETS = [
  {
    title: 'Hello, World!',
    category: 'Basics',
    code: `# SkillNova Python Coding Lab
# First program: Print output to standard console

print("Hello, World!")
print("Welcome to SkillNova's WebAssembly Python Runtime!")
`
  },
  {
    title: 'Interactive Input & Greeting',
    category: 'Input/Output',
    code: `# Interactive User Input
# Enter your name in the input box below before clicking Run Code

name = input("Enter your name: ")
role = input("Enter your prospective tech role: ")

print(f"\\n--- Candidate Profile ---")
print(f"Student: {name}")
print(f"Target Career: {role}")
print(f"Status: Enrolled in SkillNova Engineering Track")
`
  },
  {
    title: 'Variables & Data Types',
    category: 'Basics',
    code: `# Python Variables and Dynamic Typing
student_name = "Aarav Sharma"
semester_gpa = 8.85
enrolled_courses = 3
is_active = True

print(f"Student: {student_name} (Type: {type(student_name).__name__})")
print(f"GPA: {semester_gpa} (Type: {type(semester_gpa).__name__})")
print(f"Active Status: {is_active} (Type: {type(is_active).__name__})")
`
  },
  {
    title: 'If / Else Conditionals',
    category: 'Control Flow',
    code: `# Decision Making in Python
score = 85

print(f"Evaluation Score: {score}")

if score >= 90:
    grade = "A+ (Outstanding)"
elif score >= 80:
    grade = "A (Very Good - Industry Ready)"
elif score >= 70:
    grade = "B (Good - Keep Building Projects)"
else:
    grade = "C (Needs Revision)"

print(f"Final Assessment Grade: {grade}")
`
  },
  {
    title: 'For & While Loops',
    category: 'Control Flow',
    code: `# Iterations and Loops in Python
technologies = ["Python", "FastAPI", "React", "PostgreSQL", "Docker", "PyTorch"]

print("--- Iterating with For Loop ---")
for index, tech in enumerate(technologies, start=1):
    print(f"{index}. Mastering {tech}")

print("\\n--- While Loop Fibonacci Sequence ---")
a, b = 0, 1
count = 0
while count < 8:
    print(f"Fib({count}): {a}")
    a, b = b, a + b
    count += 1
`
  },
  {
    title: 'Functions & Return Values',
    category: 'Functions',
    code: `# Functions with Type Hints and Docstrings
def calculate_grade_point(credits: list[int], grades: list[float]) -> float:
    """Calculates weighted semester Grade Point Average."""
    total_credit_points = sum(c * g for c, g in zip(credits, grades))
    total_credits = sum(credits)
    return round(total_credit_points / total_credits, 2)

course_credits = [4, 4, 3, 2] # Data Structures, AI, Database, Lab
course_grades = [9.0, 8.5, 9.2, 10.0]

sgpa = calculate_grade_point(course_credits, course_grades)
print(f"Semester Weighted Grade Point: {sgpa} / 10.0")
`
  },
  {
    title: 'Lists & List Comprehensions',
    category: 'Data Structures',
    code: `# Python Lists & Functional Comprehensions
numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

# Filter even numbers and compute their squares
squared_evens = [n ** 2 for n in numbers if n % 2 == 0]

print("Original Numbers:", numbers)
print("Squared Even Numbers:", squared_evens)
print("Sum of Squares:", sum(squared_evens))
`
  },
  {
    title: 'Dictionaries & Key Lookups',
    category: 'Data Structures',
    code: `# Dictionaries and Structured Data
student_record = {
    "id": "SN-2026-001",
    "name": "Aarav Sharma",
    "cohort": "Batch 2027",
    "skills": ["Python", "TypeScript", "SQL"],
    "verified_projects": 4
}

for key, value in student_record.items():
    print(f"{key.capitalize()}: {value}")
`
  },
  {
    title: 'Object-Oriented Classes',
    category: 'OOP',
    code: `# Classes and Object-Oriented Programming
class EngineeringStudent:
    def __init__(self, name: str, branch: str, batch: int):
        self.name = name
        self.branch = branch
        self.batch = batch
        self.completed_labs = []

    def submit_lab(self, lab_title: str):
        self.completed_labs.append(lab_title)
        print(f"[SUCCESS] {self.name} submitted practical: '{lab_title}'")

    def display_status(self):
        print(f"\\nStudent: {self.name} | Branch: {self.branch} | Batch: {self.batch}")
        print(f"Total Completed Practicals: {len(self.completed_labs)}")

# Instantiate student object
student = EngineeringStudent("Aarav Sharma", "Computer Science", 2027)
student.submit_lab("Lab 1: Python Pyodide Execution")
student.submit_lab("Lab 2: Dynamic Programming & Binary Search")
student.display_status()
`
  },
  {
    title: 'Practical: Binary Search Algorithm',
    category: 'Algorithms',
    code: `# Practical Assignment: Binary Search Implementation
def binary_search(arr: list[int], target: int) -> int:
    """Returns index of target if found in sorted array, else -1."""
    left = 0
    right = len(arr) - 1

    while left <= right:
        mid = (left + right) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1

dataset = [12, 24, 35, 47, 59, 68, 73, 85, 96, 110]
search_key = 73

result_idx = binary_search(dataset, search_key)

print(f"Sorted Dataset: {dataset}")
print(f"Search Target: {search_key}")
if result_idx != -1:
    print(f"Element verified at Index: {result_idx}")
else:
    print("Element not found in dataset.")
`
  }
];

export const PythonCodingLab: React.FC<PythonCodingLabProps> = ({
  courseId,
  courseTitle,
  initialCode,
  practicalId = 'lab-py-01'
}) => {
  const { currentUser } = useAuth();
  const studentId = currentUser?.id || '';

  const [code, setCode] = useState(
    initialCode ||
    STARTER_SNIPPETS[0].code
  );

  const [inputLines, setInputLines] = useState<string>('');
  const [outputLogs, setOutputLogs] = useState<{ type: 'stdout' | 'stderr' | 'info'; text: string }[]>([
    { type: 'info', text: 'SkillNova Python 3.12 WebAssembly Runtime ready.\nClick "Run Code" to execute in browser thread.\n' }
  ]);

  const [isRunning, setIsRunning] = useState(false);
  const [isRuntimeReady, setIsRuntimeReady] = useState(false);
  const [runtimeStatusMessage, setRuntimeStatusMessage] = useState('Initializing WebAssembly runtime...');
  const [executionTimeMs, setExecutionTimeMs] = useState<number | null>(null);
  const [activeMobileTab, setActiveMobileTab] = useState<'editor' | 'input' | 'output'>('editor');

  // Saved Codes State (Supabase student_saved_codes)
  const [savedCodes, setSavedCodes] = useState<StudentSavedCode[]>([]);
  const [activeSavedCode, setActiveSavedCode] = useState<StudentSavedCode | null>(null);
  const [isLoadingSavedCodes, setIsLoadingSavedCodes] = useState(false);
  const [isSavingCode, setIsSavingCode] = useState(false);
  const [isDeletingCode, setIsDeletingCode] = useState(false);

  // Dialogs: Save/Rename & Delete Confirmation
  const [titleDialogMode, setTitleDialogMode] = useState<'create' | 'rename' | null>(null);
  const [titleInput, setTitleInput] = useState('');
  const [titleError, setTitleError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Toast / Feedback Notifications
  const [saveFeedback, setSaveFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [submissionFeedback, setSubmissionFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Download Format Dropdown State
  const [isDownloadMenuOpen, setIsDownloadMenuOpen] = useState(false);
  const downloadMenuRef = useRef<HTMLDivElement | null>(null);

  const workerRef = useRef<Worker | null>(null);

  const showSaveNotice = (type: 'success' | 'error', message: string) => {
    setSaveFeedback({ type, message });
    setTimeout(() => setSaveFeedback(null), 4500);
  };

  const fetchSavedCodes = useCallback(async () => {
    if (!studentId) {
      setSavedCodes([]);
      setActiveSavedCode(null);
      return;
    }
    setIsLoadingSavedCodes(true);
    const { data, error } = await dataService.getSavedPythonCodes(studentId);
    setIsLoadingSavedCodes(false);
    if (error) {
      showSaveNotice('error', `Could not load saved codes: ${error}`);
      return;
    }
    setSavedCodes(data);
    setActiveSavedCode((prev) => {
      if (!prev) return null;
      return data.find((item) => item.id === prev.id) || null;
    });
  }, [studentId]);

  useEffect(() => {
    void fetchSavedCodes();
  }, [fetchSavedCodes]);

  // Close Download format menu on outside click or Escape key
  useEffect(() => {
    if (!isDownloadMenuOpen) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (downloadMenuRef.current && !downloadMenuRef.current.contains(event.target as Node)) {
        setIsDownloadMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsDownloadMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDownloadMenuOpen]);

  // Initialize Pyodide Web Worker
  useEffect(() => {
    let worker: Worker | null = null;
    try {
      worker = new Worker('/pyodide-worker.js');
      workerRef.current = worker;

      worker.onmessage = (e) => {
        const { type, message, text, error, durationMs } = e.data;

        if (type === 'STATUS') {
          setRuntimeStatusMessage(message);
        } else if (type === 'READY') {
          setIsRuntimeReady(true);
          setRuntimeStatusMessage('Python 3 WebAssembly runtime ready');
        } else if (type === 'STDOUT') {
          setOutputLogs(prev => [...prev, { type: 'stdout', text }]);
        } else if (type === 'STDERR') {
          setOutputLogs(prev => [...prev, { type: 'stderr', text }]);
        } else if (type === 'RUN_START') {
          setIsRunning(true);
        } else if (type === 'RUN_COMPLETE') {
          setIsRunning(false);
          setExecutionTimeMs(durationMs);
          setOutputLogs(prev => [...prev, { type: 'info', text: `\n[Program Finished in ${durationMs}ms with Exit Code 0]` }]);
        } else if (type === 'RUNTIME_ERROR') {
          setIsRunning(false);
          setOutputLogs(prev => [...prev, { type: 'stderr', text: `\nTraceback (most recent call last):\n${error}` }]);
        } else if (type === 'INPUT_REQUEST') {
          // If the worker asks for interactive input and queue is empty
          setOutputLogs(prev => [...prev, { type: 'info', text: `[Input Requested from User]` }]);
        }
      };

      // Trigger pre-warming initialization
      worker.postMessage({ type: 'INIT' });
    } catch (err) {
      console.warn('Worker creation fallback:', err);
    }

    return () => {
      if (worker) {
        worker.terminate();
      }
    };
  }, []);

  const handleRunCode = () => {
    setOutputLogs([{ type: 'info', text: `>>> Executing Python script on ${new Date().toLocaleTimeString()}...\n` }]);
    setExecutionTimeMs(null);

    // Parse input lines array
    const inputs = inputLines.split('\n');

    if (workerRef.current) {
      workerRef.current.postMessage({
        type: 'RUN',
        code,
        inputs
      });
    } else {
      setOutputLogs(prev => [...prev, { type: 'stderr', text: 'Error: Python runtime worker is not active.' }]);
    }

    // Switch to output console on mobile
    if (window.innerWidth < 768) {
      setActiveMobileTab('output');
    }
  };

  const handleStopExecution = () => {
    if (workerRef.current) {
      workerRef.current.terminate();
      setIsRunning(false);
      setOutputLogs(prev => [...prev, { type: 'stderr', text: '\n[Execution forcefully stopped by user]' }]);

      // Recreate worker
      const newWorker = new Worker('/pyodide-worker.js');
      workerRef.current = newWorker;
      newWorker.onmessage = (e) => {
        const { type, text, error, durationMs } = e.data;
        if (type === 'READY') setIsRuntimeReady(true);
        if (type === 'STDOUT') setOutputLogs(prev => [...prev, { type: 'stdout', text }]);
        if (type === 'STDERR') setOutputLogs(prev => [...prev, { type: 'stderr', text }]);
        if (type === 'RUN_COMPLETE') {
          setIsRunning(false);
          setExecutionTimeMs(durationMs);
        }
        if (type === 'RUNTIME_ERROR') {
          setIsRunning(false);
          setOutputLogs(prev => [...prev, { type: 'stderr', text: `\n${error}` }]);
        }
      };
      newWorker.postMessage({ type: 'INIT' });
    }
  };

  const handleClearOutput = () => {
    setOutputLogs([]);
    setExecutionTimeMs(null);
  };

  const handleResetCode = () => {
    if (window.confirm('Reset editor to starter template? Your current unsaved changes will be cleared.')) {
      setCode(STARTER_SNIPPETS[0].code);
      setActiveSavedCode(null);
    }
  };

  const handleSelectSnippet = (snippetCode: string) => {
    setCode(snippetCode);
    setActiveSavedCode(null);
  };

  const handleSelectSavedCode = (selectedId: string) => {
    if (!selectedId) {
      return;
    }
    const found = savedCodes.find((item) => item.id === selectedId);
    if (found) {
      setCode(found.code);
      setActiveSavedCode(found);
    }
  };

  const handleStartNewProgram = () => {
    setActiveSavedCode(null);
    setCode(STARTER_SNIPPETS[0].code);
  };

  const handleSaveButtonClick = async () => {
    if (!studentId) {
      showSaveNotice('error', 'Please log in as a student to save your Python code.');
      return;
    }

    // If an existing saved program is currently open, update it directly
    if (activeSavedCode) {
      setIsSavingCode(true);
      const { data, error } = await dataService.updateSavedPythonCode({
        id: activeSavedCode.id,
        studentId,
        code,
      });
      setIsSavingCode(false);

      if (error || !data) {
        showSaveNotice('error', error || 'Failed to update saved code in Supabase.');
        return;
      }

      setActiveSavedCode(data);
      await fetchSavedCodes();
      showSaveNotice('success', `Updated "${data.title}" in Supabase!`);
      return;
    }

    // Otherwise open dialog asking student for a title
    setTitleInput('');
    setTitleError(null);
    setTitleDialogMode('create');
  };

  const handleOpenRenameDialog = () => {
    if (!activeSavedCode) return;
    setTitleInput(activeSavedCode.title);
    setTitleError(null);
    setTitleDialogMode('rename');
  };

  const handleOpenSaveAsNewDialog = () => {
    setTitleInput(activeSavedCode ? `${activeSavedCode.title} (Copy)` : '');
    setTitleError(null);
    setTitleDialogMode('create');
  };

  const handleConfirmTitleDialog = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = titleInput.trim();
    if (!trimmed) {
      setTitleError('Please enter a title for your Python program.');
      return;
    }
    if (!studentId) {
      setTitleError('You must be signed in to save code.');
      return;
    }

    setIsSavingCode(true);
    setTitleError(null);

    if (titleDialogMode === 'rename' && activeSavedCode) {
      const { data, error } = await dataService.updateSavedPythonCode({
        id: activeSavedCode.id,
        studentId,
        title: trimmed,
        code,
      });
      setIsSavingCode(false);

      if (error || !data) {
        setTitleError(error || 'Failed to rename saved program.');
        return;
      }

      setActiveSavedCode(data);
      setTitleDialogMode(null);
      await fetchSavedCodes();
      showSaveNotice('success', `Saved & renamed program to "${data.title}"!`);
    } else {
      const { data, error } = await dataService.createSavedPythonCode({
        studentId,
        title: trimmed,
        code,
      });
      setIsSavingCode(false);

      if (error || !data) {
        setTitleError(error || 'Failed to save program to Supabase.');
        return;
      }

      setActiveSavedCode(data);
      setTitleDialogMode(null);
      await fetchSavedCodes();
      showSaveNotice('success', `Saved "${data.title}" to My Saved Codes!`);
    }
  };

  const handleConfirmDeleteSavedCode = async () => {
    if (!activeSavedCode || !studentId) return;
    const deletedTitle = activeSavedCode.title;
    setIsDeletingCode(true);
    const { success, error } = await dataService.deleteSavedPythonCode({
      id: activeSavedCode.id,
      studentId,
    });
    setIsDeletingCode(false);

    if (!success) {
      setShowDeleteConfirm(false);
      showSaveNotice('error', error || 'Failed to delete saved program.');
      return;
    }

    setShowDeleteConfirm(false);
    setActiveSavedCode(null);
    await fetchSavedCodes();
    showSaveNotice('success', `Deleted "${deletedTitle}" from My Saved Codes.`);
  };

  const handleToggleDownloadMenu = () => {
    if (!code || code.trim().length === 0) {
      setIsDownloadMenuOpen(false);
      showSaveNotice('error', 'There is no code in the editor to download. Write some Python code first.');
      return;
    }
    setIsDownloadMenuOpen((prev) => !prev);
  };

  const handleDownloadCode = (extension: PythonDownloadExtension) => {
    setIsDownloadMenuOpen(false);
    const result = downloadPythonCodeFile({
      code,
      title: activeSavedCode?.title,
      extension,
    });
    if (!result.success || !result.filename) {
      showSaveNotice('error', result.error || 'Failed to download code file.');
      return;
    }
    showSaveNotice('success', `Downloaded "${result.filename}"`);
  };

  const handleSubmitPractical = async () => {
    if (!studentId) {
      setSubmissionFeedback({ type: 'error', message: 'Please log in as a student to submit a practical.' });
      setTimeout(() => setSubmissionFeedback(null), 4500);
      return;
    }
    if (!courseId || !UUID_REGEX.test(courseId)) {
      setSubmissionFeedback({ type: 'error', message: 'Select an enrolled course above before submitting a practical assignment.' });
      setTimeout(() => setSubmissionFeedback(null), 4500);
      return;
    }
    if (window.confirm('Submit this practical assignment for mentor evaluation?')) {
      await dataService.submitStudentPractical({
        student_id: studentId,
        student_name: currentUser?.full_name || 'Student',
        course_id: courseId,
        course_title: courseTitle,
        practical_id: activeSavedCode?.title || practicalId,
        source_code: code,
        status: 'submitted',
        submitted_at: new Date().toISOString()
      });

      setSubmissionFeedback({ type: 'success', message: 'Practical submitted successfully to your faculty mentor in Supabase!' });
      setTimeout(() => setSubmissionFeedback(null), 4500);
    }
  };

  const hasUnsavedChanges = activeSavedCode ? code !== activeSavedCode.code : false;

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* Top Banner: Controls, Snippet Selector & Mobile Panel Tabs */}
      <div className="bg-white rounded-3xl border border-[#DFE9F6] p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Title and Runtime Status */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#EAF3FF] text-[#176BFF] flex items-center justify-center shrink-0 border border-[#00A3FF]/25 shadow-xs">
            <Code2 className="w-5 h-5 text-[#176BFF]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-black text-[#15243B]">Python 3 Coding Lab</h2>
              <span className="text-[10px] font-mono font-bold px-2 py-0.2 rounded-full bg-[#EAF3FF] text-[#00A3FF] border border-[#00A3FF]/20">
                Pyodide Wasm
              </span>
            </div>
            <div className="text-[11px] text-[#73839B] flex items-center gap-1.5 mt-0.5">
              <span className={`w-1.5 h-1.5 rounded-full ${isRuntimeReady ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'}`} />
              <span>{runtimeStatusMessage}</span>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* My Saved Codes Dropdown */}
          <div className="flex items-center gap-1.5">
            <div className="relative flex items-center">
              <FolderOpen className="w-3.5 h-3.5 text-[#176BFF] absolute left-3 pointer-events-none" />
              <select
                aria-label="My Saved Codes"
                value={activeSavedCode?.id || ''}
                disabled={isLoadingSavedCodes}
                onChange={(e) => handleSelectSavedCode(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-xl bg-[#EAF3FF] border border-[#00A3FF]/30 text-xs font-bold text-[#15243B] focus:outline-hidden focus:border-[#176BFF] max-w-[200px] sm:max-w-[240px] truncate cursor-pointer"
              >
                <option value="">
                  {isLoadingSavedCodes
                    ? 'My Saved Codes (Loading...)'
                    : `My Saved Codes (${savedCodes.length})`}
                </option>
                {savedCodes.length === 0 && !isLoadingSavedCodes && (
                  <option value="" disabled>
                    No saved programs yet
                  </option>
                )}
                {savedCodes.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    {sc.title}
                  </option>
                ))}
              </select>
            </div>

            {activeSavedCode && (
              <>
                <button
                  type="button"
                  onClick={handleOpenRenameDialog}
                  title={`Rename "${activeSavedCode.title}"`}
                  className="p-1.5 rounded-xl bg-white hover:bg-[#F5F9FF] border border-[#DFE9F6] text-[#176BFF] transition"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  title={`Delete "${activeSavedCode.title}"`}
                  className="p-1.5 rounded-xl bg-white hover:bg-red-50 border border-[#DFE9F6] hover:border-red-200 text-red-600 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleStartNewProgram}
                  title="Start a new unsaved program"
                  className="p-1.5 rounded-xl bg-white hover:bg-[#F5F9FF] border border-[#DFE9F6] text-[#73839B] hover:text-[#15243B] transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>

          {/* Starter Template Selector */}
          <div className="relative">
            <select
              aria-label="Snippets and Templates"
              value=""
              onChange={(e) => {
                const selected = STARTER_SNIPPETS.find(s => s.title === e.target.value);
                if (selected) handleSelectSnippet(selected.code);
              }}
              className="px-3 py-1.5 rounded-xl bg-[#F5F9FF] border border-[#DFE9F6] text-xs font-semibold text-[#15243B] focus:outline-hidden focus:border-[#176BFF]"
            >
              <option value="">Snippets & Templates...</option>
              {STARTER_SNIPPETS.map(s => (
                <option key={s.title} value={s.title}>
                  [{s.category}] {s.title}
                </option>
              ))}
            </select>
          </div>

          {/* Reset Code */}
          <button
            type="button"
            onClick={handleResetCode}
            title="Reset code to starter template"
            className="p-2 rounded-xl bg-white hover:bg-[#F5F9FF] border border-[#DFE9F6] text-[#73839B] hover:text-[#15243B] transition"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Save Code */}
          <button
            type="button"
            onClick={handleSaveButtonClick}
            disabled={isSavingCode}
            className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-[#F5F9FF] border border-[#DFE9F6] text-xs font-bold text-[#15243B] flex items-center gap-1.5 transition shadow-xs disabled:opacity-60"
          >
            {isSavingCode ? (
              <Loader2 className="w-3.5 h-3.5 text-[#176BFF] animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5 text-[#176BFF]" />
            )}
            <span>{activeSavedCode ? 'Update Save' : 'Save'}</span>
          </button>

          {activeSavedCode && (
            <button
              type="button"
              onClick={handleOpenSaveAsNewDialog}
              title="Save a copy with a new title"
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#F5F9FF] border border-[#DFE9F6] text-xs font-semibold text-[#15243B] transition shadow-xs"
            >
              Save As
            </button>
          )}

          {/* Download Code (.py / .txt) */}
          <div className="relative" ref={downloadMenuRef}>
            <button
              type="button"
              onClick={handleToggleDownloadMenu}
              title="Download code from editor (.py or .txt)"
              aria-label="Download code"
              aria-haspopup="menu"
              aria-expanded={isDownloadMenuOpen}
              className="px-3.5 py-1.5 rounded-xl bg-white dark:bg-[#15233A] hover:bg-[#F5F9FF] dark:hover:bg-[#1C2D49] border border-[#DFE9F6] dark:border-white/15 text-xs font-bold text-[#15243B] dark:text-[#F4F7FF] flex items-center gap-1.5 transition shadow-xs"
            >
              <Download className="w-3.5 h-3.5 text-[#176BFF] dark:text-[#00D4B8]" />
              <span>Download</span>
              <ChevronDown
                className={`w-3 h-3 text-[#73839B] dark:text-[#9BAAC5] transition-transform ${
                  isDownloadMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {isDownloadMenuOpen && (
              <div
                role="menu"
                aria-label="Choose download file format"
                className="absolute left-0 sm:right-0 sm:left-auto mt-1.5 w-60 rounded-2xl bg-white dark:bg-[#0D1833] border border-[#DFE9F6] dark:border-white/15 shadow-xl py-1.5 z-40 animate-fadeIn"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleDownloadCode('py')}
                  className="w-full px-3.5 py-2 text-left text-xs text-[#15243B] dark:text-[#F0F5FF] hover:bg-[#F5F9FF] dark:hover:bg-[#15233A] flex items-center gap-2.5 transition"
                >
                  <FileCode2 className="w-4 h-4 text-[#176BFF] dark:text-[#00A8FF] shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold">Download as Python (.py)</div>
                    <div className="text-[10px] text-[#73839B] dark:text-[#9BAAC5] font-mono truncate">
                      {buildDownloadFilename(activeSavedCode?.title, 'py')}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleDownloadCode('txt')}
                  className="w-full px-3.5 py-2 text-left text-xs text-[#15243B] dark:text-[#F0F5FF] hover:bg-[#F5F9FF] dark:hover:bg-[#15233A] flex items-center gap-2.5 transition"
                >
                  <FileText className="w-4 h-4 text-[#00A3FF] dark:text-[#00D4B8] shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold">Download as Text (.txt)</div>
                    <div className="text-[10px] text-[#73839B] dark:text-[#9BAAC5] font-mono truncate">
                      {buildDownloadFilename(activeSavedCode?.title, 'txt')}
                    </div>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Submit Practical */}
          {courseId && UUID_REGEX.test(courseId) && (
            <button
              type="button"
              onClick={handleSubmitPractical}
              className="px-3.5 py-1.5 rounded-xl bg-[#EAF3FF] hover:bg-[#d8e9ff] border border-[#00A3FF]/30 text-xs font-bold text-[#176BFF] flex items-center gap-1.5 transition shadow-xs"
            >
              <Send className="w-3.5 h-3.5 text-[#00A3FF]" />
              <span>Submit Practical</span>
            </button>
          )}

          {/* Stop Button */}
          {isRunning && (
            <button
              type="button"
              onClick={handleStopExecution}
              className="px-4 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 transition shadow-md shadow-red-500/20"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Stop</span>
            </button>
          )}

          {/* Run Code Primary Button */}
          <button
            type="button"
            onClick={handleRunCode}
            disabled={isRunning}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#176BFF] to-[#00A3FF] hover:from-[#1358d4] hover:to-[#008fdb] text-white text-xs font-black shadow-md shadow-[#00A3FF]/25 flex items-center gap-2 transition hover:scale-102"
          >
            {isRunning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Running...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Run Code</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Feedback Messages */}
      {saveFeedback && (
        <div
          className={`p-3 rounded-2xl text-xs font-bold flex items-center gap-2 animate-fadeIn border ${
            saveFeedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {saveFeedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{saveFeedback.message}</span>
        </div>
      )}

      {submissionFeedback && (
        <div
          className={`p-3 rounded-2xl text-xs font-bold flex items-center gap-2 animate-fadeIn border ${
            submissionFeedback.type === 'success'
              ? 'bg-[#EAF3FF] border-[#00A3FF]/30 text-[#176BFF]'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {submissionFeedback.type === 'success' ? (
            <Sparkles className="w-4 h-4 text-[#00D9FF] shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{submissionFeedback.message}</span>
        </div>
      )}

      {/* Mobile Tab Switcher (Visible on small screens) */}
      <div className="flex md:hidden items-center gap-1 p-1 bg-white rounded-2xl border border-[#DFE9F6]">
        <button
          onClick={() => setActiveMobileTab('editor')}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition ${
            activeMobileTab === 'editor' ? 'bg-[#176BFF] text-white shadow-xs' : 'text-[#73839B]'
          }`}
        >
          Editor
        </button>
        <button
          onClick={() => setActiveMobileTab('input')}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition ${
            activeMobileTab === 'input' ? 'bg-[#176BFF] text-white shadow-xs' : 'text-[#73839B]'
          }`}
        >
          STDIN
        </button>
        <button
          onClick={() => setActiveMobileTab('output')}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition ${
            activeMobileTab === 'output' ? 'bg-[#176BFF] text-white shadow-xs' : 'text-[#73839B]'
          }`}
        >
          Console
        </button>
      </div>

      {/* Main Coding Workspace (Split Editor / Console) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Left Column: Monaco Code Editor */}
        <div className={`md:col-span-7 rounded-3xl overflow-hidden border border-[#DFE9F6] bg-white shadow-xs flex flex-col ${
          activeMobileTab !== 'editor' ? 'hidden md:flex' : 'flex'
        }`}>
          {/* Editor Header Bar */}
          <div className="h-10 bg-[#F5F9FF] border-b border-[#DFE9F6] px-4 flex items-center justify-between text-xs font-bold text-[#73839B]">
            <div className="flex items-center gap-2 min-w-0">
              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${hasUnsavedChanges ? 'bg-amber-500' : 'bg-[#176BFF]'}`} />
              <span className="text-[#15243B] truncate">
                {activeSavedCode ? activeSavedCode.title : 'main.py'}
              </span>
              {activeSavedCode && (
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full shrink-0 ${
                  hasUnsavedChanges
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-emerald-100 text-emerald-700'
                }`}>
                  {hasUnsavedChanges ? 'Modified' : 'Saved'}
                </span>
              )}
            </div>
            <span className="text-[10px] font-mono text-[#00A3FF] shrink-0">Python 3.12</span>
          </div>

          {/* Monaco Editor Component */}
          <div className="h-[440px] md:h-[480px]">
            <Editor
              height="100%"
              defaultLanguage="python"
              language="python"
              value={code}
              onChange={(val) => setCode(val || '')}
              theme="vs"
              options={{
                fontSize: 13,
                fontFamily: "'Fira Code', 'JetBrains Mono', Consolas, monospace",
                fontLigatures: true,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                lineNumbers: 'on',
                roundedSelection: true,
                automaticLayout: true,
                tabSize: 4,
                wordWrap: 'on',
                bracketPairColorization: { enabled: true },
                suggestOnTriggerCharacters: true,
                quickSuggestions: { other: true, comments: false, strings: false }
              }}
            />
          </div>
        </div>

        {/* Right Column: Standard Input & Output Console */}
        <div className={`md:col-span-5 flex-col space-y-4 ${
          activeMobileTab === 'editor' ? 'hidden md:flex' : 'flex'
        }`}>
          {/* Standard Input (input()) Section */}
          <div className={`rounded-3xl border border-[#DFE9F6] bg-white p-4 shadow-xs space-y-2 ${
            activeMobileTab === 'output' ? 'hidden md:block' : 'block'
          }`}>
            <div className="flex items-center justify-between text-xs font-bold text-[#15243B]">
              <span className="flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-[#176BFF]" />
                Standard Input (stdin for input())
              </span>
              <span className="text-[10px] text-[#73839B] font-mono">1 line per prompt</span>
            </div>
            <textarea
              rows={2}
              value={inputLines}
              onChange={(e) => setInputLines(e.target.value)}
              placeholder="Values provided to input() statements (separated by newline)..."
              className="w-full p-2.5 rounded-xl bg-[#F5F9FF] border border-[#DFE9F6] text-xs font-mono text-[#15243B] focus:outline-hidden focus:border-[#176BFF]"
            />
          </div>

          {/* Output Terminal Console */}
          <div className={`flex-1 rounded-3xl overflow-hidden border border-[#DFE9F6] bg-[#15243B] text-[#F5F9FF] shadow-xs flex flex-col ${
            activeMobileTab === 'input' ? 'hidden md:flex' : 'flex'
          }`}>
            {/* Terminal Header */}
            <div className="h-10 bg-[#101A2D] border-b border-white/10 px-4 flex items-center justify-between text-xs font-bold text-[#9BAAC2]">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                <span className="text-white">Console Output</span>
                {executionTimeMs !== null && (
                  <span className="text-[10px] font-mono text-[#00D9FF]">
                    ({executionTimeMs}ms)
                  </span>
                )}
              </div>

              <button
                onClick={handleClearOutput}
                className="text-[11px] hover:text-white flex items-center gap-1 text-[#9BAAC2] transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </div>

            {/* Terminal Content Stream */}
            <div className="p-4 flex-1 h-[320px] md:h-[360px] overflow-y-auto font-mono text-xs leading-relaxed space-y-1">
              {outputLogs.map((log, idx) => (
                <pre
                  key={idx}
                  className={`whitespace-pre-wrap ${
                    log.type === 'stdout'
                      ? 'text-emerald-300'
                      : log.type === 'stderr'
                      ? 'text-rose-400'
                      : 'text-[#00D9FF]/80 italic'
                  }`}
                >
                  {log.text}
                </pre>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Save / Rename Program Dialog */}
      {titleDialogMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSavingCode) {
              setTitleDialogMode(null);
            }
          }}
        >
          <div className="bg-white dark:bg-[#0D1833] rounded-3xl border border-[#DFE9F6] dark:border-white/10 p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#EAF3FF] dark:bg-[#15233A] text-[#176BFF] dark:text-[#00A8FF] flex items-center justify-center">
                  <Save className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-[#15243B] dark:text-white">
                    {titleDialogMode === 'rename' ? 'Rename Saved Program' : 'Save Python Program'}
                  </h3>
                  <p className="text-[11px] text-[#73839B] dark:text-[#9BAAC5]">
                    {titleDialogMode === 'rename'
                      ? 'Update the title for this saved program in Supabase.'
                      : 'Enter a meaningful title to save this code to your account.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTitleDialogMode(null)}
                disabled={isSavingCode}
                className="p-1.5 rounded-xl text-[#73839B] hover:text-[#15243B] dark:hover:text-white transition"
                aria-label="Close dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmTitleDialog} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#15243B] dark:text-[#F4F7FF] block">
                  Program Title *
                </label>
                <input
                  type="text"
                  autoFocus
                  value={titleInput}
                  onChange={(e) => {
                    setTitleInput(e.target.value);
                    if (titleError) setTitleError(null);
                  }}
                  placeholder="e.g. Variables and Data Types"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F9FF] dark:bg-[#070D1E] border border-[#DFE9F6] dark:border-white/15 text-xs text-[#15243B] dark:text-white focus:outline-hidden focus:border-[#176BFF]"
                />
                <p className="text-[10px] text-[#73839B] dark:text-[#9BAAC5]">
                  Examples: Student Details Program, Number Guessing Game, Python Loops Practice
                </p>
              </div>

              {titleError && (
                <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-500/30 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
                  <span>{titleError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setTitleDialogMode(null)}
                  disabled={isSavingCode}
                  className="px-4 py-2 rounded-xl bg-[#F5F9FF] dark:bg-[#15233A] border border-[#DFE9F6] dark:border-white/10 text-xs font-bold text-[#475569] dark:text-[#CBD5E1] transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingCode}
                  className="px-4 py-2 rounded-xl bg-[#176BFF] hover:bg-[#1258d4] text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-[#176BFF]/20 transition disabled:opacity-60"
                >
                  {isSavingCode ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>{titleDialogMode === 'rename' ? 'Save Name' : 'Save Code'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {showDeleteConfirm && activeSavedCode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isDeletingCode) {
              setShowDeleteConfirm(false);
            }
          }}
        >
          <div className="bg-white dark:bg-[#0D1833] rounded-3xl border border-[#DFE9F6] dark:border-white/10 p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-[#15243B] dark:text-white">
                  Delete Saved Program?
                </h3>
                <p className="text-xs text-[#73839B] dark:text-[#9BAAC5] mt-0.5">
                  Are you sure you want to delete <strong className="text-[#15243B] dark:text-white">"{activeSavedCode.title}"</strong>? This action cannot be undone.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={isDeletingCode}
                className="px-4 py-2 rounded-xl bg-[#F5F9FF] dark:bg-[#15233A] border border-[#DFE9F6] dark:border-white/10 text-xs font-bold text-[#475569] dark:text-[#CBD5E1] transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteSavedCode}
                disabled={isDeletingCode}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-red-600/20 transition disabled:opacity-60"
              >
                {isDeletingCode ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Program</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
