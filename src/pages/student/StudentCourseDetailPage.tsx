import React, { useState, useEffect, useRef } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import {
  ArrowLeft, Layers, Video, FileText, Sparkles,
  CheckCircle2, Clock, Play, ExternalLink,
  Presentation as PresIcon, Download, BookOpen,
  ChevronDown, ChevronUp, Lock, Calendar, AlertCircle, Eye, ShieldCheck, Check,
  HelpCircle, RotateCcw, Circle, PlusCircle, ChevronLeft, ChevronRight
} from 'lucide-react';
import { dataService } from '../../services/dataService';
import { EmbeddedVideoPlayer } from '../../components/resource/EmbeddedVideoPlayer';
import { SkillNovaDocumentViewer } from '../../components/resource/SkillNovaDocumentViewer';
import { ResourceDocumentViewer } from '../../components/resource/ResourceDocumentViewer';
import { DynamicFlashcardViewer } from '../../components/practice/DynamicFlashcardViewer';
import type { Topic, Presentation, CourseModule, CourseSubModule, Flashcard, InterviewQuestion } from '../../types';

export const StudentCourseDetailPage: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const [searchParams] = useSearchParams();

  const [course, setCourse] = useState(() => dataService.getCourseById(courseId || ''));
  const [modules, setModules] = useState<CourseModule[]>(() => dataService.getModulesForCourse(courseId || ''));
  const [allTopics, setAllTopics] = useState<Topic[]>(() => dataService.getReleasedTopics(courseId || ''));
  const [allPresentations, setAllPresentations] = useState<Presentation[]>(() => dataService.getPresentations(courseId || ''));
  const [allFlashcards, setAllFlashcards] = useState<Flashcard[]>(() => dataService.getFlashcards(courseId || ''));
  const [allInterviews, setAllInterviews] = useState<InterviewQuestion[]>(() => dataService.getInterviewQuestions(courseId || ''));
  const [, setSyncRevision] = useState(0);

  // Subscribe to realtime updates from Supabase
  useEffect(() => {
    void dataService.syncCoursesFromSupabase();
    void dataService.syncModulesFromSupabase();
    void dataService.syncSubModulesFromSupabase();
    void dataService.syncTopicsFromSupabase();
    void dataService.syncPresentationsFromSupabase();
    void dataService.syncFlashcardsFromSupabase();
    void dataService.syncInterviewQuestionsFromSupabase();
    void dataService.syncLearningResourcesFromSupabase();
    const refresh = () => {
      setCourse(dataService.getCourseById(courseId || ''));
      setModules(dataService.getModulesForCourse(courseId || ''));
      setAllTopics(dataService.getReleasedTopics(courseId || ''));
      setAllPresentations(dataService.getPresentations(courseId || ''));
      setAllFlashcards(dataService.getFlashcards(courseId || ''));
      setAllInterviews(dataService.getInterviewQuestions(courseId || ''));
      setSyncRevision((r) => r + 1);
    };
    const unsub = dataService.subscribe(refresh);
    const timer = window.setInterval(() => {
      dataService.checkScheduledReleases();
      refresh();
    }, 15000);
    return () => {
      unsub();
      window.clearInterval(timer);
    };
  }, [courseId]);

  // Selected Module State: 'all' or specific module ID
  const [selectedModuleId, setSelectedModuleId] = useState<string>(() => searchParams.get('module') || 'all');
  const [isModuleDropdownOpen, setIsModuleDropdownOpen] = useState(false);

  // Expanded state for All Modules Accordions
  const [expandedModuleIds, setExpandedModuleIds] = useState<Record<string, boolean>>({});

  // Dedicated Horizontal Resource Category Filter for specific module mode
  type ResourceCategory = 'all' | 'videos' | 'ppt' | 'notes' | 'interview' | 'flashcards';
  const [activeCategory, setActiveCategory] = useState<ResourceCategory>(() => {
    const t = (searchParams.get('type') || '').toLowerCase();
    if (t === 'video' || t === 'videos') return 'videos';
    if (t === 'ppt' || t === 'notes' || t === 'interview' || t === 'flashcards') return t;
    return 'all';
  });

  useEffect(() => {
    const modParam = searchParams.get('module');
    const typeParam = (searchParams.get('type') || '').toLowerCase();
    if (modParam) {
      setSelectedModuleId(modParam);
    }
    if (typeParam === 'video' || typeParam === 'videos') {
      setActiveCategory('videos');
    } else if (typeParam === 'ppt' || typeParam === 'notes' || typeParam === 'interview' || typeParam === 'flashcards') {
      setActiveCategory(typeParam as ResourceCategory);
    }
  }, [searchParams]);

  // Active in-page video
  const [activeVideoTopic, setActiveVideoTopic] = useState<Topic | null>(null);

  // Roadmap progress
  const roadmapProgress = dataService.getStudentRoadmapProgress(undefined, course?.id || '');

  // Helper to determine module completion status (Requirement 2)
  const isModuleCompleted = (mod: CourseModule): boolean => {
    const subMods = mod.sub_modules || [];
    if (subMods.length > 0) {
      return subMods.every(sm => roadmapProgress.completed_sub_modules.includes(sm.id));
    }
    return roadmapProgress.completed_sub_modules.includes(mod.id);
  };

  // Toggle Module Completion handler (persists to Supabase student_progress)
  const handleToggleModuleComplete = async (mod: CourseModule, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!course) return;
    await dataService.toggleModuleCompletion('', course.id, mod.id);
  };

  // Toggle Accordion section in All Modules mode
  const toggleModuleAccordion = (modId: string) => {
    setExpandedModuleIds(prev => ({
      ...prev,
      [modId]: prev[modId] === undefined ? false : !prev[modId]
    }));
  };

  if (!course) {
    return (
      <div className="text-center py-20 space-y-4 max-w-md mx-auto">
        <h2 className="text-xl font-bold text-slate-800 dark:text-white">Course Not Found</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          The requested course is not assigned to your account or has been archived.
        </p>
        <Link to="/student/courses" className="text-xs text-[#00A3FF] font-bold hover:underline">
          Return to My Courses
        </Link>
      </div>
    );
  }

  // Helper to get grouped resources for any module
  const getModuleResources = (modId: string) => {
    const modTopics = allTopics.filter(t => t.module_id === modId);

    // 1. Videos (public.learning_resources where resource_type = 'video' + legacy topics fallback)
    const lrVideos: Topic[] = dataService
      .getLearningResources(course?.id, modId)
      .filter((lr) => {
        const rt = (lr.resource_type || '').toLowerCase();
        return rt === 'video' || rt === 'drive_video';
      })
      .map((lr) => ({
        id: lr.id,
        module_id: modId,
        course_id: lr.course_id,
        title: lr.title,
        description:
          (lr.content && typeof lr.content === 'object' ? lr.content.description : '') ||
          'Course video lecture.',
        class_date:
          (lr.content && typeof lr.content === 'object' ? lr.content.class_date : '') ||
          (lr.published_at ? new Date(lr.published_at).toISOString().split('T')[0] : ''),
        order_index: 0,
        recording_url: lr.url,
        recording_link: lr.url,
        drive_video_url: lr.url,
        resource_type: lr.resource_type,
        is_published: true,
        release_status: lr.release_status as any,
        scheduled_release_at: lr.scheduled_release_at,
        released_at: lr.released_at,
        published_at: lr.published_at,
        has_recording: true,
        has_notes: false,
        has_quiz: false,
        has_flashcards: false,
        created_at: lr.created_at || new Date().toISOString(),
      }));

    const topicVideos = modTopics.filter(
      (t) =>
        t.recording_url ||
        t.recording_link ||
        t.resource_type === 'video' ||
        t.resource_type === 'drive_video',
    );

    const seenVideoIds = new Set<string>();
    const seenVideoSigs = new Set<string>();
    const videos = [...lrVideos, ...topicVideos]
      .filter((v) => {
        if (!v.id || seenVideoIds.has(v.id)) return false;
        const urlSig = (v.recording_url || v.recording_link || '').trim().toLowerCase();
        const titleSig = (v.title || '').trim().toLowerCase();
        const sig = `${titleSig}::${urlSig}`;
        if (urlSig && seenVideoSigs.has(sig)) return false;
        seenVideoIds.add(v.id);
        if (urlSig) seenVideoSigs.add(sig);
        return true;
      })
      .sort(
        (a, b) =>
          new Date(a.created_at || a.published_at || 0).getTime() -
          new Date(b.created_at || b.published_at || 0).getTime(),
      );

    // 2. PPT Presentations (Strict deduplication by URL and title to prevent double-display; exclude legacy mock PPTs)
    const lrPpts = dataService.getLearningResources(course?.id, modId)
      .filter(lr => lr.resource_type === 'presentation' || dataService.classifyLearningResource(lr) === 'ppt')
      .map(lr => ({
        id: lr.id,
        module_id: modId,
        course_id: lr.course_id,
        title: lr.title,
        description: 'Course presentation slides.',
        ppt_url: lr.url,
        total_slides: 10,
        release_status: lr.release_status,
        scheduled_release_at: lr.scheduled_release_at,
        is_published: lr.release_status === 'released' || lr.release_status === 'published' || (lr.release_status as any) === 'active'
      }));

    const ppts = allPresentations.filter(p => p.module_id === modId && !p.id.startsWith('pres-'));
    const topicPpts = modTopics.filter(t =>
      (t.resource_type === 'ppt' || t.resource_type === 'ppt_presentation') &&
      !t.id.startsWith('top-fs-') &&
      !ppts.some(p =>
        p.id === t.id ||
        (p.ppt_url && t.ppt_url && p.ppt_url.trim().toLowerCase() === t.ppt_url.trim().toLowerCase()) ||
        (p.title && t.title && p.title.trim().toLowerCase() === t.title.trim().toLowerCase())
      ) &&
      !lrPpts.some(lp =>
        lp.id === t.id ||
        (lp.ppt_url && t.ppt_url && lp.ppt_url.trim().toLowerCase() === t.ppt_url.trim().toLowerCase()) ||
        (lp.title && t.title && lp.title.trim().toLowerCase() === t.title.trim().toLowerCase())
      )
    );

    const rawCombinedPpts = [...lrPpts, ...ppts, ...topicPpts];
    const seenPptIds = new Set<string>();
    const deduplicatedPpts = rawCombinedPpts
      .filter(p => {
        if (!p.id || p.id.startsWith('pres-mock') || p.id.startsWith('top-fs-')) return false;
        if (seenPptIds.has(p.id)) return false;
        seenPptIds.add(p.id);
        return true;
      })
      .sort((a, b) => new Date((a as any).created_at || 0).getTime() - new Date((b as any).created_at || 0).getTime());

    // 3. Notes & Documents (combining topic notes and learning_resources table)
    const topicNotes = modTopics.filter(t =>
      (t.resource_type === 'notes' || (t.drive_notes_link && !t.ppt_url)) &&
      t.resource_type !== 'interview' &&
      t.resource_type !== 'doc_questions'
    );
    const dbNotes = dataService.getLearningResources(course?.id, modId)
      .filter(lr => dataService.classifyLearningResource(lr) === 'notes')
      .map(lr => ({
        id: lr.id,
        module_id: modId,
        course_id: lr.course_id,
        title: lr.title,
        description: 'Course study material and reading notes.',
        drive_notes_link: lr.url,
        doc_url: lr.url,
        pdf_url: lr.resource_type === 'pdf' ? lr.url : undefined,
        resource_type: lr.resource_type,
        release_status: lr.release_status,
        scheduled_release_at: lr.scheduled_release_at,
        created_at: lr.created_at,
        published_at: lr.published_at,
        class_date: lr.published_at ? new Date(lr.published_at).toISOString().split('T')[0] : 'Today'
      }));

    const rawNotes = [...dbNotes, ...topicNotes];
    const seenNoteIds = new Set<string>();
    const notes = rawNotes
      .filter(n => {
        if (!n.id || n.id.startsWith('top-mock')) return false;
        if (seenNoteIds.has(n.id)) return false;
        seenNoteIds.add(n.id);
        return true;
      })
      .sort((a, b) => new Date((a as any).created_at || (a as any).published_at || 0).getTime() - new Date((b as any).created_at || (b as any).published_at || 0).getTime());

    // 4. Interview Questions (public.interview_questions + learning_resources documents)
    const tableInterviewDocs = allInterviews
      .filter((iq) => iq.module_id === modId || (iq.topic_id && modTopics.some((t) => t.id === iq.topic_id)))
      .map((iq) => {
        const resolvedDocUrl =
          (iq.doc_url || '').trim() ||
          (iq.source_ref || '').trim() ||
          (iq.model_answer && iq.model_answer.trim().startsWith('http') ? iq.model_answer.trim() : '');
        return {
          id: iq.id,
          module_id: modId,
          course_id: iq.course_id || course?.id,
          title: iq.title || iq.topic_title || iq.question || 'Interview Reference Guide',
          description: iq.description || '',
          doc_url: resolvedDocUrl,
          drive_notes_link: resolvedDocUrl,
          pdf_url: resolvedDocUrl,
          created_at: iq.created_at,
          release_status: iq.release_status,
          scheduled_release_at: iq.scheduled_release_at,
          is_published: iq.is_published,
        };
      });

    const dbInterviewDocs = dataService.getLearningResources(course?.id, modId)
      .filter(lr => dataService.classifyLearningResource(lr) === 'interview')
      .map(lr => ({
        id: lr.id,
        module_id: modId,
        course_id: lr.course_id,
        title: lr.title,
        doc_url: lr.url,
        drive_notes_link: lr.url,
        pdf_url: lr.url,
        created_at: lr.created_at,
        release_status: lr.release_status,
        scheduled_release_at: lr.scheduled_release_at,
        is_published: lr.release_status === 'released' || lr.release_status === 'published' || (lr.release_status as any) === 'active',
      }));

    const topicInterviews = modTopics.filter(t =>
      t.resource_type === 'interview' || t.resource_type === 'doc_questions'
    );

    const rawInterviewDocs = [...tableInterviewDocs, ...dbInterviewDocs, ...topicInterviews];
    const seenInterviewIds = new Set<string>();
    const interviewDocs = rawInterviewDocs
      .filter(d => {
        if (!d.id) return false;
        if (seenInterviewIds.has(d.id)) return false;
        seenInterviewIds.add(d.id);
        return true;
      })
      .sort((a, b) => new Date((a as any).created_at || 0).getTime() - new Date((b as any).created_at || 0).getTime());

    // 5. Flashcards (Retrieved directly from Supabase for this module)
    const flashcards = dataService.getFlashcardsForModule(modId, course?.id);

    return {
      videos,
      ppts: deduplicatedPpts,
      notes,
      interviews: interviewDocs,
      topicInterviews: interviewDocs,
      interviewDocs,
      flashcards,
      totalCount: videos.length + deduplicatedPpts.length + notes.length + interviewDocs.length + flashcards.length
    };
  };

  // Active single module resolution
  const activeModule = modules.find(m => m.id === selectedModuleId);
  const activeModuleResources = activeModule ? getModuleResources(activeModule.id) : null;

  return (
    <div className="space-y-6 animate-fadeIn max-w-6xl mx-auto pb-16">
      {/* Back Link */}
      <Link
        to="/student/courses"
        className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1F2937] dark:text-slate-300 hover:text-[#176BFF] transition"
      >
        <ArrowLeft className="w-3.5 h-3.5 text-[#1F2937] dark:text-slate-300" />
        <span>Back to Enrolled Courses</span>
      </Link>

      {/* Course Header Banner */}
      <div className="bg-white dark:bg-[#0A1224] rounded-3xl border border-slate-200 dark:border-white/10 p-6 md:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#00A3FF]/15 text-[#00A3FF] border border-[#00A3FF]/30 font-mono">
              {course.category}
            </span>
            <span className="text-xs text-[#1F2937] dark:text-slate-300 font-mono font-bold">
              {course.duration_weeks} Weeks Cohort
            </span>
          </div>

          <h1 className="text-2xl md:text-3xl font-black text-[#111827] dark:text-white tracking-tight">
            {course.title}
          </h1>

          <p className="text-xs md:text-sm text-[#1F2937] dark:text-slate-300 leading-relaxed font-medium">
            {course.description}
          </p>

          <div className="flex flex-wrap items-center gap-4 text-xs pt-1 text-[#1F2937] dark:text-slate-300 font-mono font-semibold">
            <span>Mentor: <strong className="text-[#176BFF] dark:text-[#00A3FF] font-bold">{course.mentor_name}</strong></span>
            <span>•</span>
            <span>{modules.length} Modules • {allTopics.length} Learning Resources</span>
          </div>
        </div>

        {/* Syllabus Progress Card */}
        <div className="bg-slate-50 dark:bg-[#060B18] p-5 rounded-2xl border border-slate-200 dark:border-white/10 space-y-2 md:min-w-[220px]">
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="text-[#111827] dark:text-slate-200">Course Mastery</span>
            <span className="text-[#176BFF] dark:text-[#00A3FF] font-mono">{roadmapProgress.progress_percentage}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#176BFF] to-[#00A3FF] rounded-full transition-all duration-500"
              style={{ width: `${roadmapProgress.progress_percentage}%` }}
            />
          </div>
          <div className="text-[10px] text-[#1F2937] dark:text-slate-400 text-center pt-1 font-mono font-bold">
            {roadmapProgress.completed_sub_modules.length} lessons completed
          </div>
        </div>
      </div>

      {/* COMBINED MODULE DROPDOWN & SELECTION INTERFACE (Requirement 2 & 3) */}
      <div className="bg-white dark:bg-[#0A1224] rounded-3xl border border-slate-200 dark:border-white/10 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#00A3FF]/15 text-[#00A3FF] border border-[#00A3FF]/30 flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <label className="text-xs font-mono font-bold text-[#176BFF] dark:text-[#00A3FF] uppercase tracking-wider block">
                Curriculum Module Navigation
              </label>
              <span className="text-xs text-[#1F2937] dark:text-slate-400 font-medium">
                Select a specific module or browse All Modules grouped together
              </span>
            </div>
          </div>

          {/* Custom Styled Module Dropdown Container */}
          <div className="relative w-full sm:w-auto sm:min-w-[340px]">
            <button
              type="button"
              onClick={() => setIsModuleDropdownOpen(prev => !prev)}
              className="w-full px-4 py-3 rounded-2xl bg-slate-50 dark:bg-[#060B18] border border-slate-300 dark:border-white/15 text-xs font-bold text-slate-900 dark:text-white flex items-center justify-between gap-3 shadow-xs hover:border-[#00A3FF] transition"
            >
              <span className="truncate flex items-center gap-2">
                {selectedModuleId === 'all' ? (
                  <>
                    <span className="text-[#00A3FF] font-black">All Modules</span>
                    <span className="text-slate-400 font-mono">({modules.length} Units)</span>
                  </>
                ) : (
                  <>
                    <span className="text-[#00A3FF] font-black">
                      Module {modules.findIndex(m => m.id === selectedModuleId) + 1} –
                    </span>
                    <span className="truncate">{activeModule?.title}</span>
                    {activeModule && (
                      isModuleCompleted(activeModule) ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      ) : (
                        <Circle className="w-3 h-3 text-slate-400 shrink-0" />
                      )
                    )}
                  </>
                )}
              </span>
              <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isModuleDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Dropdown Menu Items */}
            {isModuleDropdownOpen && (
              <div className="absolute top-full left-0 right-0 mt-2 z-40 bg-white dark:bg-[#0A1224] rounded-2xl border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden py-1.5 animate-fadeIn max-h-80 overflow-y-auto">
                {/* 1. All Modules Option */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedModuleId('all');
                    setIsModuleDropdownOpen(false);
                  }}
                  className={`w-full px-4 py-2.5 text-xs text-left font-bold flex items-center justify-between transition ${selectedModuleId === 'all'
                      ? 'bg-[#00A3FF]/15 text-[#00A3FF]'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5'
                    }`}
                >
                  <span className="flex items-center gap-2">
                    <Layers className="w-3.5 h-3.5 text-[#00A3FF]" />
                    <span>All Modules (Full Curriculum Overview)</span>
                  </span>
                  {selectedModuleId === 'all' && (
                    <span className="w-2 h-2 rounded-full bg-[#00A3FF]" />
                  )}
                </button>

                <div className="border-t border-slate-100 dark:border-white/5 my-1" />

                {/* 2. Individual Modules List with Checkmarks/Circles (Requirement 2) */}
                {modules.map((mod, idx) => {
                  const isCompleted = isModuleCompleted(mod);
                  const isSelected = selectedModuleId === mod.id;

                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => {
                        setSelectedModuleId(mod.id);
                        setIsModuleDropdownOpen(false);
                        setActiveCategory('all');
                      }}
                      className={`w-full px-4 py-2.5 text-xs text-left font-semibold flex items-center justify-between transition ${isSelected
                          ? 'bg-[#00A3FF]/15 text-[#00A3FF] font-bold'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5'
                        }`}
                    >
                      <span className="truncate pr-3">
                        Module {idx + 1} – {mod.title}
                      </span>

                      {/* Completed = green checkmark (✓), Incomplete = neutral circle (○) */}
                      <span className="shrink-0 flex items-center font-mono">
                        {isCompleted ? (
                          <span className="flex items-center gap-1 text-emerald-500 font-bold" title="Completed Module">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                            <span className="text-[10px]">✓</span>
                          </span>
                        ) : (
                          <span className="text-slate-400 font-bold text-xs" title="Incomplete Module">
                            ○
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Selected Single Module Action Bar */}
        {selectedModuleId !== 'all' && activeModule && (
          <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-[#00A3FF]">ACTIVE UNIT:</span>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {activeModule.title}
              </h3>
            </div>

            <button
              type="button"
              onClick={() => handleToggleModuleComplete(activeModule)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 self-start sm:self-auto shrink-0 ${isModuleCompleted(activeModule)
                  ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/25'
                  : 'bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/10'
                }`}
            >
              {isModuleCompleted(activeModule) ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Module Marked Complete ✓</span>
                </>
              ) : (
                <>
                  <Circle className="w-3.5 h-3.5 text-slate-400" />
                  <span>Mark Module as Complete</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODE 1: ALL MODULES SELECTED (Grouped by module, independently collapsible) */}
      {/* ========================================================================= */}
      {selectedModuleId === 'all' ? (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-mono">
              Full Course Curriculum Units ({modules.length} Modules)
            </h3>
            <span className="text-xs text-slate-400 font-mono">Grouped by Module</span>
          </div>

          {modules.map((mod, modIdx) => {
            const isCompleted = isModuleCompleted(mod);
            const isExpanded = expandedModuleIds[mod.id] !== false; // Default expanded
            const res = getModuleResources(mod.id);

            return (
              <div
                key={mod.id}
                className="bg-white dark:bg-[#0A1224] rounded-3xl border border-slate-200 dark:border-white/10 shadow-sm overflow-hidden transition-all duration-200"
              >
                {/* Module Accordion Header */}
                <div
                  onClick={() => toggleModuleAccordion(mod.id)}
                  className="p-5 sm:p-6 cursor-pointer flex items-center justify-between gap-4 hover:bg-slate-50/50 dark:hover:bg-white/2 transition select-none"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-2xl bg-[#00A3FF]/15 text-[#00A3FF] border border-[#00A3FF]/30 flex items-center justify-center shrink-0 font-bold font-mono">
                      {modIdx + 1}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono font-bold uppercase text-[#00A3FF]">
                          Module {modIdx + 1}
                        </span>
                        {isCompleted ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center gap-1 font-mono">
                            <Check className="w-3 h-3" /> Completed
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-white/5 text-slate-500 border border-slate-200 dark:border-white/10 font-mono">
                            ○ In Progress
                          </span>
                        )}
                      </div>
                      <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                        {mod.title}
                      </h4>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="hidden sm:inline-block text-xs font-mono px-3 py-1 rounded-full bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-[#9BAAC5] border border-slate-200 dark:border-white/10">
                      {res.totalCount} Resources
                    </span>
                    <button
                      type="button"
                      className="p-2 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300"
                      aria-label={isExpanded ? 'Collapse module' : 'Expand module'}
                    >
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Module Resources Body */}
                {isExpanded && (
                  <div className="px-3.5 sm:px-6 pb-6 pt-2 border-t border-slate-200 dark:border-white/10 space-y-6 animate-fadeIn">
                    {res.totalCount === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#060B18] rounded-2xl border border-dashed border-slate-200 dark:border-white/10">
                        No learning resources published for this module yet.
                      </div>
                    ) : (
                      <>
                        {/* 1. Videos in this module */}
                        {res.videos.length > 0 && (
                          <div className="space-y-3">
                            <h5 className="text-xs font-bold uppercase tracking-wider text-rose-500 flex items-center gap-1.5 font-mono">
                              <Video className="w-3.5 h-3.5 shrink-0" /> Videos ({res.videos.length})
                            </h5>
                            <div className="video-list flex flex-col gap-6 w-full">
                              {res.videos.map((v, vIdx) => (
                                <div
                                  key={v.id || vIdx}
                                  className="video-item-card bg-slate-50 dark:bg-[#060B18] rounded-2xl p-2.5 sm:p-4 border border-slate-200 dark:border-white/10 shadow-sm space-y-2.5"
                                >
                                  <div className="flex items-center justify-between gap-2 px-1">
                                    <div className="min-w-0">
                                      <h6 className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white truncate">
                                        {v.title}
                                      </h6>
                                      <p className="text-[10px] sm:text-xs text-[#1F2937] dark:text-[#CBD5E1] truncate font-semibold">
                                        Module {modIdx + 1}: {mod.title}
                                      </p>
                                    </div>
                                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-500 dark:text-rose-400 border border-rose-500/20 shrink-0 font-bold">
                                      1080p HD
                                    </span>
                                  </div>
                                  <EmbeddedVideoPlayer
                                    url={v.recording_url || v.recording_link || ''}
                                    title={v.title}
                                    subtitle={`Module ${modIdx + 1}: ${mod.title}`}
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 2. PPT Presentations in this module */}
                        {res.ppts.length > 0 && (
                          <div className="space-y-3 pt-2">
                            <h5 className="text-xs font-bold uppercase tracking-wider text-amber-500 flex items-center gap-1.5 font-mono">
                              <PresIcon className="w-3.5 h-3.5 shrink-0" /> PPT Presentations ({res.ppts.length})
                            </h5>
                            <div className="grid grid-cols-1 gap-4">
                              {res.ppts.map(p => (
                                <SkillNovaDocumentViewer
                                  key={p.id}
                                  url={p.ppt_url || ''}
                                  title={p.title}
                                  resourceType="ppt"
                                  startRange={(p as any).slide_start || 1}
                                  endRange={(p as any).slide_end || (p as any).total_slides}
                                  totalRange={(p as any).total_slides}
                                  rangeUnit="slides"
                                />
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 3. Notes & Documents in this module */}
                        {res.notes.length > 0 && (
                          <div className="space-y-3 pt-2">
                            <h5 className="text-xs font-bold uppercase tracking-wider text-blue-500 flex items-center gap-1.5 font-mono">
                              <FileText className="w-3.5 h-3.5" /> Notes & Documents ({res.notes.length})
                            </h5>
                            <div className="grid grid-cols-1 gap-4">
                              {res.notes.map(n => {
                                const isHeld = n.release_status === 'held' || n.release_status === 'hold';
                                if (isHeld) {
                                  return (
                                    <div key={n.id} className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between">
                                      <div className="flex items-center gap-3">
                                        <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400">
                                          <Lock className="w-5 h-5" />
                                        </div>
                                        <div>
                                          <h5 className="text-xs font-bold text-white flex items-center gap-2">
                                            {n.title}
                                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono">
                                              Locked (On Hold)
                                            </span>
                                          </h5>
                                          <p className="text-[11px] text-slate-400 mt-0.5">{n.description || 'This document is currently on hold by mentor.'}</p>
                                        </div>
                                      </div>
                                      <div className="text-[11px] text-amber-400 font-semibold px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center gap-1">
                                        <Lock className="w-3 h-3" /> Locked
                                      </div>
                                    </div>
                                  );
                                }
                                return (
                                  <ResourceDocumentViewer
                                    key={n.id}
                                    resourceId={n.id}
                                    url={n.drive_notes_link || n.doc_url || n.pdf_url || ''}
                                    title={n.title}
                                    resourceType="notes"
                                  />
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* 4. Interview Questions in this module */}
                        {res.interviews.length > 0 && (
                          <div className="space-y-3 pt-2">
                            <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-500 flex items-center gap-1.5 font-mono">
                              <HelpCircle className="w-3.5 h-3.5" /> Interview Documents & Reference Guides ({res.interviews.length})
                            </h5>
                            <div className="grid grid-cols-1 gap-4">
                              {res.interviews.map((iq: any) => (
                                <ResourceDocumentViewer
                                  key={iq.id}
                                  resourceId={iq.id}
                                  url={iq.doc_url || iq.drive_notes_link || iq.pdf_url || iq.url || ''}
                                  title={iq.title || 'Interview Reference Guide'}
                                  resourceType="interview"
                                />
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 5. Flashcards in this module */}
                        {res.flashcards.length > 0 && (
                          <div className="space-y-3 pt-2">
                            <h5 className="text-xs font-bold uppercase tracking-wider text-purple-500 flex items-center gap-1.5 font-mono">
                              <BookOpen className="w-3.5 h-3.5" /> Dynamic Flashcards ({res.flashcards.length})
                            </h5>
                            <DynamicFlashcardViewer
                              flashcards={res.flashcards}
                              moduleTitle={`Module ${modIdx + 1}: ${mod.title}`}
                            />
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* ========================================================================= */
        /* MODE 2: SPECIFIC MODULE SELECTED (Horizontal category tabs & contents)     */
        /* ========================================================================= */
        activeModule && activeModuleResources && (
          <div className="space-y-6">
            {/* Horizontal Resource Category Bar */}
            <div className="bg-white dark:bg-[#0A1224] rounded-2xl border border-slate-200 dark:border-white/10 p-2 shadow-xs">
              <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-0.5 no-scrollbar scroll-smooth">
                {[
                  { id: 'all' as const, label: 'All Resources', icon: Layers, count: activeModuleResources.totalCount },
                  { id: 'videos' as const, label: 'Videos', icon: Video, count: activeModuleResources.videos.length },
                  { id: 'ppt' as const, label: 'PPT Presentations', icon: PresIcon, count: activeModuleResources.ppts.length },
                  { id: 'notes' as const, label: 'Notes & Documents', icon: FileText, count: activeModuleResources.notes.length },
                  { id: 'interview' as const, label: 'Interview Questions', icon: HelpCircle, count: activeModuleResources.interviews.length },
                  { id: 'flashcards' as const, label: 'Flashcards', icon: BookOpen, count: activeModuleResources.flashcards.length },
                ].map(cat => {
                  const isSelected = activeCategory === cat.id;
                  const Icon = cat.icon;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setActiveCategory(cat.id)}
                      className={`px-4 py-2.5 rounded-xl text-xs font-semibold shrink-0 transition-all flex items-center gap-2 border ${isSelected
                          ? 'bg-[#00A8FF] text-white border-[#00A8FF] shadow-md shadow-[#00A8FF]/25 font-bold'
                          : 'bg-slate-50 dark:bg-[#060B18] text-slate-600 dark:text-[#9BAAC5] border-slate-200 dark:border-white/10 hover:border-[#00A8FF]/50 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-white' : 'text-[#00A8FF]'}`} />
                      <span>{cat.label}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-[#9BAAC5]'
                        }`}>
                        {cat.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Category Content Area */}
            <div className="space-y-6 animate-fadeIn">

              {/* 1. VIDEOS */}
              {(activeCategory === 'videos' || activeCategory === 'all') && (
                <div className="bg-white dark:bg-[#0A1224] rounded-3xl border border-slate-200 dark:border-white/10 p-3.5 sm:p-5 md:p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-rose-500/15 text-rose-500 border border-rose-500/30 flex items-center justify-center shrink-0">
                        <Video className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">Curriculum Video Recordings</h4>
                        <p className="text-[11px] sm:text-xs text-slate-500 dark:text-[#9BAAC5] truncate">In-platform video player</p>
                      </div>
                    </div>
                    <span className="text-[11px] sm:text-xs font-mono px-2.5 py-1 rounded-full bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-[#9BAAC5] border border-slate-200 dark:border-white/10 shrink-0 whitespace-nowrap">
                      {activeModuleResources.videos.length} Videos
                    </span>
                  </div>

                  {activeModuleResources.videos.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#060B18] rounded-2xl border border-dashed border-slate-200 dark:border-white/10">
                      No video lectures published yet for this module.
                    </div>
                  ) : (
                    <div className="video-list flex flex-col gap-6 w-full">
                      {activeModuleResources.videos.map((v, vIdx) => (
                        <div
                          key={v.id || vIdx}
                          className="video-item-card bg-slate-50 dark:bg-[#060B18] rounded-2xl p-2.5 sm:p-4 border border-slate-200 dark:border-white/10 shadow-sm space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2 px-1">
                            <div className="min-w-0">
                              <h5 className="text-xs sm:text-sm font-extrabold text-[#111827] dark:text-white truncate">
                                {v.title}
                              </h5>
                              <p className="text-[10px] sm:text-xs text-[#1F2937] dark:text-[#CBD5E1] truncate font-semibold">
                                Lesson {vIdx + 1} • {activeModule.title}
                              </p>
                            </div>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-500 dark:text-rose-400 border border-rose-500/20 shrink-0 font-bold">
                              1080p HD
                            </span>
                          </div>
                          <EmbeddedVideoPlayer
                            url={v.recording_url || v.recording_link || ''}
                            title={v.title}
                            subtitle={activeModule.title}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 2. PPT PRESENTATIONS */}
              {(activeCategory === 'ppt' || activeCategory === 'all') && (
                <div className="bg-white dark:bg-[#0A1224] rounded-3xl border border-slate-200 dark:border-white/10 p-3.5 sm:p-5 md:p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-amber-500/15 text-amber-500 border border-amber-500/30 flex items-center justify-center shrink-0">
                        <PresIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">Presentation Decks & Slides</h4>
                        <p className="text-[11px] sm:text-xs text-slate-500 dark:text-[#9BAAC5] truncate">In-platform viewer with slide restrictions</p>
                      </div>
                    </div>
                    <span className="text-[11px] sm:text-xs font-mono px-2.5 py-1 rounded-full bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-[#9BAAC5] border border-slate-200 dark:border-white/10 shrink-0 whitespace-nowrap">
                      {activeModuleResources.ppts.length} Decks
                    </span>
                  </div>

                  {activeModuleResources.ppts.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#060B18] rounded-2xl border border-dashed border-slate-200 dark:border-white/10">
                      No presentation slide decks assigned yet for this module.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4">
                      {activeModuleResources.ppts.map(p => (
                        <SkillNovaDocumentViewer
                          key={p.id}
                          url={p.ppt_url || ''}
                          title={p.title}
                          resourceType="ppt"
                          startRange={(p as any).slide_start || 1}
                          endRange={(p as any).slide_end || (p as any).total_slides}
                          totalRange={(p as any).total_slides}
                          rangeUnit="slides"
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 3. NOTES & DOCUMENTS */}
              {(activeCategory === 'notes' || activeCategory === 'all') && (
                <div className="bg-white dark:bg-[#0A1224] rounded-3xl border border-slate-200 dark:border-white/10 p-3.5 sm:p-5 md:p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-500 border border-blue-500/30 flex items-center justify-center">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-base font-bold text-slate-900 dark:text-white">Notes & Study Sheets</h4>
                        <p className="text-xs text-slate-500 dark:text-[#9BAAC5]">In-platform scrollable documents</p>
                      </div>
                    </div>
                    <span className="text-xs font-mono px-3 py-1 rounded-full bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-[#9BAAC5] border border-slate-200 dark:border-white/10">
                      {activeModuleResources.notes.length} Documents
                    </span>
                  </div>

                  {activeModuleResources.notes.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#060B18] rounded-2xl border border-dashed border-slate-200 dark:border-white/10">
                      No study notes or documents published yet for this module.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4">
                      {activeModuleResources.notes.map(n => {
                        const isHeld = n.release_status === 'held' || n.release_status === 'hold';
                        if (isHeld) {
                          return (
                            <div key={n.id} className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400">
                                  <Lock className="w-5 h-5" />
                                </div>
                                <div>
                                  <h5 className="text-xs font-bold text-white flex items-center gap-2">
                                    {n.title}
                                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono">
                                      Locked (On Hold)
                                    </span>
                                  </h5>
                                  <p className="text-[11px] text-slate-400 mt-0.5">{n.description || 'This document is currently on hold by mentor.'}</p>
                                </div>
                              </div>
                              <div className="text-[11px] text-amber-400 font-semibold px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center gap-1">
                                <Lock className="w-3 h-3" /> Locked
                              </div>
                            </div>
                          );
                        }
                        return (
                          <ResourceDocumentViewer
                            key={n.id}
                            resourceId={n.id}
                            url={n.drive_notes_link || n.doc_url || n.pdf_url || ''}
                            title={n.title}
                            resourceType="notes"
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* 4. INTERVIEW QUESTIONS (Document / PDF Resource View) */}
              {(activeCategory === 'interview' || activeCategory === 'all') && (() => {
                const docs = activeModuleResources.interviewDocs || [];

                return (
                  <div className="bg-white dark:bg-[#0A1224] rounded-3xl border border-slate-200 dark:border-white/10 p-3.5 sm:p-5 md:p-6 shadow-sm space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 flex items-center justify-center">
                          <HelpCircle className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="text-base font-bold text-slate-900 dark:text-white">Interview Questions & Reference Documents</h4>
                          <p className="text-xs text-slate-500 dark:text-[#9BAAC5]">Full document and cheat sheet reference materials for interview preparation</p>
                        </div>
                      </div>
                      <span className="text-xs font-mono px-3 py-1 rounded-full bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-[#9BAAC5] border border-slate-200 dark:border-white/10">
                        {docs.length} {docs.length === 1 ? 'Document' : 'Documents'}
                      </span>
                    </div>

                    {docs.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#060B18] rounded-2xl border border-dashed border-slate-200 dark:border-white/10">
                        No interview question documents assigned yet for this module.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-4">
                        {docs.map((iq: any) => (
                          <div key={iq.id} className="space-y-2">
                            <div className="flex items-center justify-between gap-2 px-1">
                              <h5 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                                {iq.title || 'Interview Reference Guide'}
                              </h5>
                            </div>
                            <ResourceDocumentViewer
                              resourceId={iq.id}
                              url={iq.doc_url || iq.drive_notes_link || iq.pdf_url || iq.url || ''}
                              title={iq.title || 'Interview Reference Guide'}
                              resourceType="interview"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* 5. FLASHCARDS */}
              {(activeCategory === 'flashcards' || activeCategory === 'all') && (
                <div className="bg-white dark:bg-[#0A1224] rounded-3xl border border-slate-200 dark:border-white/10 p-5 sm:p-6 md:p-8 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-purple-500/15 text-purple-400 border border-purple-500/30 flex items-center justify-center">
                        <BookOpen className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-base font-bold text-slate-900 dark:text-white">Module Dynamic Flashcards</h4>
                        <p className="text-xs text-slate-500 dark:text-[#9BAAC5]">Interactive front/back review cards</p>
                      </div>
                    </div>
                    <span className="text-xs font-mono px-3 py-1 rounded-full bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-[#9BAAC5] border border-slate-200 dark:border-white/10">
                      {activeModuleResources.flashcards.length} Cards
                    </span>
                  </div>

                  <DynamicFlashcardViewer
                    flashcards={activeModuleResources.flashcards}
                    moduleTitle={activeModule.title}
                  />
                </div>
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
};

export default StudentCourseDetailPage;
