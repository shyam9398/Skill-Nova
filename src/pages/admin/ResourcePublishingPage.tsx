import React, { useState, useEffect } from 'react';
import {
  UploadCloud, Video, Presentation, FileText, HelpCircle,
  Layers, CheckCircle2, AlertCircle, Clock, Trash2, Edit3,
  Calendar, Eye, Play, Sparkles, Plus, X, Check, Save,
  ChevronRight, RefreshCw, Lock, ShieldCheck, AlertTriangle, BookOpen
} from 'lucide-react';
import { dataService } from '../../services/dataService';
import { resolveResourceUrl } from '../../utils/resourceUrlResolver';
import type { Course, CourseModule, CourseSubModule, Topic, Flashcard } from '../../types';

export type ResourceType = 'video' | 'ppt' | 'notes' | 'interview' | 'flashcards';

export const ResourcePublishingPage: React.FC = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [selectedModuleId, setSelectedModuleId] = useState('');
  const [subModules, setSubModules] = useState<CourseSubModule[]>([]);
  const [selectedSubModuleId, setSelectedSubModuleId] = useState('');
  const [moduleTopics, setModuleTopics] = useState<Topic[]>([]);
  const [selectedTopicId, setSelectedTopicId] = useState('');

  // Exactly the 5 Resource Types required
  const [selectedType, setSelectedType] = useState<ResourceType>('video');

  // Shared form fields
  const [topicTitle, setTopicTitle] = useState('');
  const [curriculumName, setCurriculumName] = useState('Core Engineering Track');
  const [classDate, setClassDate] = useState(new Date().toISOString().split('T')[0]);
  const [topicDesc, setTopicDesc] = useState('');

  // 1. Video URL
  const [videoUrl, setVideoUrl] = useState('');

  // 2. PPT Presentation URL & Slide Restrictions
  const [pptUrl, setPptUrl] = useState('');
  const [pptTotalSlides, setPptTotalSlides] = useState(60);
  const [pptSlideStart, setPptSlideStart] = useState(1);
  const [pptSlideEnd, setPptSlideEnd] = useState(20);

  // 3. Notes & Documents URL & Page Restrictions
  const [notesDocUrl, setNotesDocUrl] = useState('');
  const [notesTotalPages, setNotesTotalPages] = useState(30);
  const [notesPageStart, setNotesPageStart] = useState(1);
  const [notesPageEnd, setNotesPageEnd] = useState(15);

  // 4. Interview Questions URL & Page Restrictions
  const [interviewDocUrl, setInterviewDocUrl] = useState('');
  const [interviewTotalPages, setInterviewTotalPages] = useState(25);
  const [interviewPageStart, setInterviewPageStart] = useState(1);
  const [interviewPageEnd, setInterviewPageEnd] = useState(10);

  // Multi-card Flashcards State (Requirement 5)
  const [flashcardItems, setFlashcardItems] = useState<Array<{ id: string; question: string; answer: string; difficulty: 'easy' | 'medium' | 'hard' }>>([
    { id: '1', question: '', answer: '', difficulty: 'medium' }
  ]);

  // Structured Interview Q&A State (Requirement 6)
  const [interviewMode, setInterviewMode] = useState<'qa' | 'doc'>('qa');
  const [interviewQAList, setInterviewQAList] = useState<Array<{ id: string; question: string; answer: string; roleCategory: string }>>([
    { id: '1', question: '', answer: '', roleCategory: 'Full Stack Engineer' }
  ]);
  const [existingInterviews, setExistingInterviews] = useState<any[]>([]);

  // Edit Modals State
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
  const [editTopicTitle, setEditTopicTitle] = useState('');
  const [editTopicDesc, setEditTopicDesc] = useState('');
  const [editTopicUrl, setEditTopicUrl] = useState('');

  const [editingFlashcard, setEditingFlashcard] = useState<Flashcard | null>(null);
  const [editFcQuestion, setEditFcQuestion] = useState('');
  const [editFcAnswer, setEditFcAnswer] = useState('');
  const [editFcDifficulty, setEditFcDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [editFcReleaseAction, setEditFcReleaseAction] = useState<'release' | 'hold'>('release');
  const [editFcScheduleDate, setEditFcScheduleDate] = useState('');
  const [editFcScheduleHour, setEditFcScheduleHour] = useState('10');
  const [editFcScheduleMinute, setEditFcScheduleMinute] = useState('00');
  const [editFcSchedulePeriod, setEditFcSchedulePeriod] = useState<'AM' | 'PM'>('AM');

  const [editingInterview, setEditingInterview] = useState<any | null>(null);
  const [editIqQuestion, setEditIqQuestion] = useState('');
  const [editIqAnswer, setEditIqAnswer] = useState('');
  const [editIqRole, setEditIqRole] = useState('');

  // Release / Hold Scheduling management in Asia/Kolkata (IST)
  const [releaseAction, setReleaseAction] = useState<'release' | 'hold'>('release');
  const [scheduleDate, setScheduleDate] = useState(new Date().toISOString().split('T')[0]);
  const [scheduleHour, setScheduleHour] = useState('10');
  const [scheduleMinute, setScheduleMinute] = useState('00');
  const [schedulePeriod, setSchedulePeriod] = useState<'AM' | 'PM'>('AM');
  const [selectedTimezone] = useState('Asia/Kolkata');

  // Edit Topic Publishing Automation State
  const [editReleaseAction, setEditReleaseAction] = useState<'release' | 'hold'>('release');
  const [editScheduleDate, setEditScheduleDate] = useState('');
  const [editScheduleHour, setEditScheduleHour] = useState('10');
  const [editScheduleMinute, setEditScheduleMinute] = useState('00');
  const [editSchedulePeriod, setEditSchedulePeriod] = useState<'AM' | 'PM'>('AM');

  // Feedback banner
  const [feedback, setFeedback] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [existingResources, setExistingResources] = useState<Topic[]>([]);
  const [existingFlashcards, setExistingFlashcards] = useState<Flashcard[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Quick Module creation modal
  const [showQuickAddModule, setShowQuickAddModule] = useState(false);
  const [quickModuleTitle, setQuickModuleTitle] = useState('');
  const [quickModuleDesc, setQuickModuleDesc] = useState('');

  useEffect(() => {
    void dataService.syncCoursesFromSupabase();
    void dataService.syncModulesFromSupabase();
    void dataService.syncSubModulesFromSupabase();
    void dataService.syncTopicsFromSupabase();
    void dataService.syncPresentationsFromSupabase();
    void dataService.syncFlashcardsFromSupabase();
    void dataService.syncInterviewQuestionsFromSupabase();
    loadData();
    const unsubscribe = dataService.subscribe(loadData);
    return () => unsubscribe();
  }, []);

  // Modal background scroll lock & escape listener (Requirement 1)
  useEffect(() => {
    const isAnyModalOpen = Boolean(editingTopic || editingFlashcard || editingInterview || showQuickAddModule);
    if (isAnyModalOpen) {
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setEditingTopic(null);
          setEditingFlashcard(null);
          setEditingInterview(null);
          setShowQuickAddModule(false);
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = 'unset';
        window.removeEventListener('keydown', handleKeyDown);
      };
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [editingTopic, editingFlashcard, editingInterview, showQuickAddModule]);

  const loadData = () => {
    const list = dataService.getCoursesForCurrentUser();
    setCourses(list);
    const activeCourseId = selectedCourseId || (list.length > 0 ? list[0].id : '');
    let activeModId = '';
    if (activeCourseId) {
      if (!selectedCourseId) setSelectedCourseId(activeCourseId);
      const mods = dataService.getModulesForCourse(activeCourseId);
      setModules(mods);
      if (mods.length > 0) {
        activeModId = (selectedModuleId && mods.some(m => m.id === selectedModuleId)) ? selectedModuleId : mods[0].id;
        setSelectedModuleId(activeModId);
        const subMods = dataService.getSubModules(activeModId, activeCourseId);
        setSubModules(subMods);
        if (subMods.length > 0 && (!selectedSubModuleId || !subMods.some(s => s.id === selectedSubModuleId))) {
          setSelectedSubModuleId(subMods[0].id);
        }
      } else {
        setSelectedModuleId('');
        setSubModules([]);
        setSelectedSubModuleId('');
      }
    }
    const allTopics = dataService.getAllAdminTopics();
    setExistingResources(allTopics);

    const scopedTopics = allTopics.filter(
      (t) => t.course_id === activeCourseId && (!activeModId || t.module_id === activeModId),
    );
    setModuleTopics(scopedTopics);
    setSelectedTopicId((prev) =>
      prev && scopedTopics.some((t) => t.id === prev) ? prev : (scopedTopics[0]?.id || ''),
    );

    const allCards = dataService.getFlashcards();
    setExistingFlashcards(
      activeCourseId
        ? allCards.filter((fc) => !fc.course_id || fc.course_id === activeCourseId)
        : allCards,
    );
    const allIqs = dataService.getInterviewQuestions();
    setExistingInterviews(
      activeCourseId
        ? allIqs.filter((iq) => !iq.course_id || iq.course_id === activeCourseId)
        : allIqs,
    );
  };

  const handleCourseChange = (courseId: string) => {
    setSelectedCourseId(courseId);
    const mods = dataService.getModulesForCourse(courseId);
    setModules(mods);
    const nextModId = mods[0]?.id || '';
    setSelectedModuleId(nextModId);
    if (mods.length > 0) {
      const subMods = dataService.getSubModules(nextModId, courseId);
      setSubModules(subMods);
      setSelectedSubModuleId(subMods[0]?.id || '');
    } else {
      setSubModules([]);
      setSelectedSubModuleId('');
    }
    const scopedTopics = dataService
      .getAllAdminTopics(courseId)
      .filter((t) => !nextModId || t.module_id === nextModId);
    setModuleTopics(scopedTopics);
    setSelectedTopicId(scopedTopics[0]?.id || '');
  };

  const handleModuleChange = (moduleId: string) => {
    setSelectedModuleId(moduleId);
    const subMods = dataService.getSubModules(moduleId, selectedCourseId);
    setSubModules(subMods);
    if (subMods.length > 0) {
      setSelectedSubModuleId(subMods[0].id);
    } else {
      setSelectedSubModuleId('');
    }
    const scopedTopics = dataService
      .getAllAdminTopics(selectedCourseId)
      .filter((t) => t.module_id === moduleId);
    setModuleTopics(scopedTopics);
    setSelectedTopicId(scopedTopics[0]?.id || '');
  };

  // Validation function for page / slide restrictions (Requirement 9)
  const validateRange = (total: number, start: number, end: number, label: string): string | null => {
    if (total <= 0) return `${label} total must be greater than 0.`;
    if (start < 1) return `${label} starting position must be at least 1.`;
    if (end < start) return `${label} ending position cannot be less than starting position.`;
    if (end > total) return `${label} ending position (${end}) cannot exceed total (${total}).`;
    return null;
  };

  // Save Resource Handler
  const handleSaveResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourseId || !selectedModuleId) {
      setFeedback({ type: 'error', message: 'Please select a Course and Curriculum Module.' });
      return;
    }

    // Special case for flashcard creation (Multi-Card Deck)
    if (selectedType === 'flashcards') {
      if (isSubmitting) return;
      const validCards = flashcardItems.filter(f => f.question.trim() && f.answer.trim());
      if (validCards.length === 0) {
        setFeedback({ type: 'error', message: 'At least one Flashcard with Question and Answer is required.' });
        return;
      }

      setIsSubmitting(true);
      try {
        const isReleased = releaseAction === 'release';
        let hour24 = parseInt(scheduleHour, 10) || 10;
        if (schedulePeriod === 'PM' && hour24 < 12) hour24 += 12;
        if (schedulePeriod === 'AM' && hour24 === 12) hour24 = 0;
        const hourStr = String(hour24).padStart(2, '0');
        const minStr = String(parseInt(scheduleMinute, 10) || 0).padStart(2, '0');
        let scheduledIso: string | undefined = undefined;
        if (!isReleased) {
          const scheduledMs = new Date(`${scheduleDate}T${hourStr}:${minStr}:00+05:30`).getTime();
          if (isNaN(scheduledMs) || scheduledMs <= Date.now()) {
            setFeedback({ type: 'error', message: 'Scheduled release must be set to a future date and time.' });
            setIsSubmitting(false);
            return;
          }
          scheduledIso = new Date(scheduledMs).toISOString();
        }

        // Resolve valid topics.id UUID (never pass module_id/sub_module_id as topic_id)
        const targetTopic = selectedTopicId
          ? moduleTopics.find((t) => t.id === selectedTopicId)
          : await dataService.ensureModuleTopic(selectedCourseId, selectedModuleId);
        const resolvedTopicId = targetTopic ? targetTopic.id : (await dataService.ensureModuleTopic(selectedCourseId, selectedModuleId)).id;
        setSelectedTopicId(resolvedTopicId);

        for (let i = 0; i < validCards.length; i++) {
          const card = validCards[i];
          await dataService.addFlashcard({
            course_id: selectedCourseId,
            module_id: selectedModuleId,
            topic_id: resolvedTopicId,
            question: card.question.trim(),
            answer: card.answer.trim(),
            difficulty: card.difficulty,
            is_published: isReleased,
            release_status: isReleased ? 'released' : 'scheduled',
            scheduled_release_at: scheduledIso
          });
        }

        await dataService.syncFlashcardsFromSupabase(true);
        setFlashcardItems([{ id: '1', question: '', answer: '', difficulty: 'medium' }]);
        loadData();
        setFeedback({
          type: 'success',
          message: `${validCards.length} Flashcard(s) saved permanently to Supabase!`
        });
        setTimeout(() => setFeedback(null), 4000);
      } catch (err: any) {
        setFeedback({ type: 'error', message: err?.message || 'Failed to save flashcards to Supabase.' });
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Special case for Structured Interview Q&A (Requirement 6)
    if (selectedType === 'interview' && interviewMode === 'qa') {
      if (isSubmitting) return;
      const validQAs = interviewQAList.filter(q => q.question.trim() && q.answer.trim());
      if (validQAs.length === 0) {
        setFeedback({ type: 'error', message: 'At least one Interview Question with Question and Answer is required.' });
        return;
      }

      setIsSubmitting(true);
      try {
        const isReleased = releaseAction === 'release';
        let hour24 = parseInt(scheduleHour, 10) || 10;
        if (schedulePeriod === 'PM' && hour24 < 12) hour24 += 12;
        if (schedulePeriod === 'AM' && hour24 === 12) hour24 = 0;
        const hourStr = String(hour24).padStart(2, '0');
        const minStr = String(parseInt(scheduleMinute, 10) || 0).padStart(2, '0');
        let scheduledIso: string | undefined = undefined;
        if (!isReleased) {
          const scheduledMs = new Date(`${scheduleDate}T${hourStr}:${minStr}:00+05:30`).getTime();
          if (isNaN(scheduledMs) || scheduledMs <= Date.now()) {
            setFeedback({ type: 'error', message: 'Scheduled release must be set to a future date and time.' });
            setIsSubmitting(false);
            return;
          }
          scheduledIso = new Date(scheduledMs).toISOString();
        }

        // Resolve valid topics.id UUID (or reuse/create module topic container; never pass module_id as topic_id)
        const targetTopic = selectedTopicId
          ? moduleTopics.find((t) => t.id === selectedTopicId)
          : await dataService.ensureModuleTopic(selectedCourseId, selectedModuleId, topicTitle.trim() || undefined);
        const resolvedTopicId = targetTopic
          ? targetTopic.id
          : (await dataService.ensureModuleTopic(selectedCourseId, selectedModuleId, topicTitle.trim() || undefined)).id;
        setSelectedTopicId(resolvedTopicId);

        for (const item of validQAs) {
          await dataService.addInterviewQuestion(
            resolvedTopicId,
            item.question.trim(),
            item.answer.trim(),
            item.roleCategory || 'Full Stack Engineer',
            [],
            {
              course_id: selectedCourseId,
              module_id: selectedModuleId,
              is_published: isReleased,
              release_status: isReleased ? 'released' : 'scheduled',
              scheduled_release_at: scheduledIso
            }
          );
        }

        await dataService.syncInterviewQuestionsFromSupabase(true);
        setInterviewQAList([{ id: '1', question: '', answer: '', roleCategory: 'Full Stack Engineer' }]);
        loadData();
        setFeedback({
          type: 'success',
          message: `${validQAs.length} Interview Question(s) saved permanently to Supabase! Status: ${isReleased ? 'RELEASED Immediately' : `SCHEDULED for ${scheduleDate} at ${scheduleHour}:${scheduleMinute} ${schedulePeriod} (IST)`
            }`
        });
        setTimeout(() => setFeedback(null), 5000);
      } catch (err: any) {
        setFeedback({ type: 'error', message: err?.message || 'Failed to save interview questions.' });
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Standard Topic / Document / Video / PPT Resource validation
    if (!topicTitle.trim()) {
      setFeedback({ type: 'error', message: 'Resource Title is required.' });
      return;
    }

    // Restriction validations
    if (selectedType === 'ppt') {
      const err = validateRange(pptTotalSlides, pptSlideStart, pptSlideEnd, 'Slide restriction');
      if (err) {
        setFeedback({ type: 'error', message: err });
        return;
      }
    } else if (selectedType === 'notes') {
      const err = validateRange(notesTotalPages, notesPageStart, notesPageEnd, 'Document page restriction');
      if (err) {
        setFeedback({ type: 'error', message: err });
        return;
      }
    } else if (selectedType === 'interview' && interviewMode === 'doc') {
      const err = validateRange(interviewTotalPages, interviewPageStart, interviewPageEnd, 'Interview document restriction');
      if (err) {
        setFeedback({ type: 'error', message: err });
        return;
      }
    }

    const isReleased = releaseAction === 'release';
    let hour24 = parseInt(scheduleHour, 10) || 10;
    if (schedulePeriod === 'PM' && hour24 < 12) hour24 += 12;
    if (schedulePeriod === 'AM' && hour24 === 12) hour24 = 0;
    const hourStr = String(hour24).padStart(2, '0');
    const minStr = String(parseInt(scheduleMinute, 10) || 0).padStart(2, '0');
    let scheduledIso: string | undefined = undefined;
    if (!isReleased) {
      const scheduledMs = new Date(`${scheduleDate}T${hourStr}:${minStr}:00+05:30`).getTime();
      if (isNaN(scheduledMs) || scheduledMs <= Date.now()) {
        setFeedback({ type: 'error', message: 'Scheduled release must be set to a future date and time.' });
        return;
      }
      scheduledIso = new Date(scheduledMs).toISOString();
    }

    let payload: Partial<Topic> = {
      course_id: selectedCourseId,
      module_id: selectedModuleId,
      sub_module_id: selectedSubModuleId || undefined,
      title: topicTitle.trim(),
      description: topicDesc.trim() || `${selectedType.toUpperCase()} resource for ${curriculumName}`,
      class_date: classDate,
      resource_type: selectedType,
      curriculum_name: curriculumName,
      timezone: selectedTimezone,
      is_published: isReleased,
      release_status: isReleased ? 'released' : 'scheduled',
      release_mode: isReleased ? 'immediate' : 'scheduled',
      scheduled_release_at: scheduledIso,
      released_at: isReleased ? new Date().toISOString() : undefined,
      published_at: isReleased ? new Date().toISOString() : undefined,
      released_by: 'Administrator'
    };

    setIsSubmitting(true);
    try {
      if (selectedType === 'video') {
        const resolved = resolveResourceUrl(videoUrl, 'video');
        payload.recording_link = videoUrl.trim();
        payload.recording_url = resolved.embedUrl || videoUrl.trim();
        payload.drive_video_url = videoUrl.trim();
        payload.has_recording = true;
      } else if (selectedType === 'ppt') {
        const resolved = resolveResourceUrl(pptUrl, 'ppt');
        payload.ppt_url = pptUrl.trim();
        payload.ppt_file_url = resolved.embedUrl || pptUrl.trim();
        payload.total_slides = pptTotalSlides;
        payload.slide_start = pptSlideStart;
        payload.slide_end = pptSlideEnd;

        // Dedicated presentations table
        const pres = await dataService.addPresentation({
          course_id: selectedCourseId,
          module_id: selectedModuleId,
          sub_module_id: selectedSubModuleId || undefined,
          title: topicTitle.trim(),
          description: topicDesc.trim(),
          ppt_url: pptUrl.trim(),
          total_slides: pptTotalSlides,
          uploaded_by: 'Administrator'
        });

        await dataService.addSlideAllocation({
          presentation_id: pres.id,
          sub_module_id: selectedSubModuleId || undefined,
          start_slide: pptSlideStart,
          end_slide: pptSlideEnd,
          release_status: isReleased ? 'released' : 'scheduled',
          scheduled_release_at: scheduledIso,
        });
      } else if (selectedType === 'notes') {
        const resolved = resolveResourceUrl(notesDocUrl, 'notes');
        payload.drive_notes_link = notesDocUrl.trim();
        payload.doc_url = resolved.embedUrl || notesDocUrl.trim();
        payload.pdf_url = notesDocUrl.trim();
        payload.has_notes = true;
        payload.doc_page_range = `Pages ${notesPageStart}–${notesPageEnd} of ${notesTotalPages}`;
        payload.total_slides = notesTotalPages;
        payload.slide_start = notesPageStart;
        payload.slide_end = notesPageEnd;
      } else if (selectedType === 'interview') {
        const resolved = resolveResourceUrl(interviewDocUrl, 'interview');
        payload.drive_notes_link = interviewDocUrl.trim();
        payload.doc_url = resolved.embedUrl || interviewDocUrl.trim();
        payload.pdf_url = interviewDocUrl.trim();
        payload.doc_page_range = `Pages ${interviewPageStart}–${interviewPageEnd} of ${interviewTotalPages}`;
        payload.total_slides = interviewTotalPages;
        payload.slide_start = interviewPageStart;
        payload.slide_end = interviewPageEnd;
      }

      const createdTopic = await dataService.addTopic(payload);

      // Reset form
      setTopicTitle('');
      setTopicDesc('');
      setVideoUrl('');
      setPptUrl('');
      setNotesDocUrl('');
      setInterviewDocUrl('');

      setFeedback({
        type: 'success',
        message: `Resource "${createdTopic.title}" saved successfully to Supabase! Status: ${isReleased ? 'RELEASED Immediately' : `SCHEDULED for ${scheduleDate} at ${scheduleHour}:${scheduleMinute} ${schedulePeriod} (IST)`
          }`
      });
      setTimeout(() => setFeedback(null), 5000);
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Failed to persist resource to database. Please try again.'
      });
      setTimeout(() => setFeedback(null), 5000);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Quick module creation
  const handleQuickAddModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourseId || !quickModuleTitle.trim()) return;

    try {
      const createdMod = await dataService.addModule(
        selectedCourseId,
        quickModuleTitle.trim(),
        quickModuleDesc.trim() || undefined,
        modules.length + 1
      );

      setShowQuickAddModule(false);
      setQuickModuleTitle('');
      setQuickModuleDesc('');
      setSelectedModuleId(createdMod.id);
      setFeedback({ type: 'success', message: `Module "${createdMod.title}" created in Supabase!` });
      setTimeout(() => setFeedback(null), 4000);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Error creating module.' });
    }
  };

  const selectedCourse = courses.find((c) => c.id === selectedCourseId);
  const selectedModule = modules.find((m) => m.id === selectedModuleId);

  // Filter existing resources by current course and module
  const currentFilteredResources = existingResources.filter(t => {
    const matchCourse = t.course_id === selectedCourseId;
    const matchModule = !selectedModuleId || t.module_id === selectedModuleId;
    if (!matchCourse || !matchModule) return false;

    if (selectedType === 'video') return t.resource_type === 'video' || t.resource_type === 'drive_video' || Boolean(t.recording_url || t.recording_link);
    if (selectedType === 'ppt') return t.resource_type === 'ppt' || t.resource_type === 'ppt_presentation' || Boolean(t.ppt_url);
    if (selectedType === 'notes') return t.resource_type === 'notes' || (t.resource_type !== 'interview' && Boolean(t.drive_notes_link && !t.ppt_url));
    if (selectedType === 'interview') return t.resource_type === 'interview' || t.resource_type === 'doc_questions';
    return false;
  });

  return (
    <div className="space-y-6 animate-fadeIn pb-16">
      {/* Feedback banner */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl text-xs font-semibold flex items-center justify-between shadow-lg transition-all ${feedback.type === 'success'
            ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'
            : 'bg-rose-500/20 border border-rose-500/40 text-rose-300'
            }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertCircle className="w-4 h-4 text-rose-400" />}
            <span>{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="opacity-70 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-[#397BFF]/20 text-[#77B4FF] border border-[#397BFF]/40">
            CURRICULUM PROVISIONING
          </span>
          <span className="text-xs text-emerald-400 font-mono flex items-center gap-1 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" /> Supabase Synchronized
          </span>
        </div>
        <h1 className="text-2xl lg:text-3xl font-black text-[#F0F5FF] flex items-center gap-2">
          <UploadCloud className="w-7 h-7 text-[#397BFF]" />
          Learning Resources Management
        </h1>
        <p className="text-xs text-[#9BAAC2] mt-0.5 max-w-3xl">
          Provision curriculum learning materials matching the 5 student resource categories: Videos, PPT Presentations, Notes & Documents, Interview Questions, and Flashcards.
        </p>
      </div>

      {/* Course & Module Selector Bar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#101A2D] border border-[#1F2E47] p-5 rounded-3xl shadow-xl">
        {/* Course Dropdown */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[#F0F5FF] uppercase tracking-wider font-mono block">
            1. Select Course / Track *
          </label>
          <select
            aria-label="Select Course Track"
            value={selectedCourseId}
            onChange={(e) => handleCourseChange(e.target.value)}
            className="w-full bg-[#15233A] text-xs text-[#F0F5FF] font-semibold px-4 py-2.5 rounded-xl border border-[#1F2E47] outline-none focus:border-[#397BFF] transition cursor-pointer"
          >
            {courses.length === 0 ? (
              <option value="">No authorized courses found</option>
            ) : (
              courses.map((c) => (
                <option key={c.id} value={c.id} className="bg-[#11192A]">
                  {c.title}
                </option>
              ))
            )}
          </select>
        </div>

        {/* Module Dropdown */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[#F0F5FF] uppercase tracking-wider font-mono block">
              2. Select Curriculum Module *
            </label>
            <button
              type="button"
              onClick={() => setShowQuickAddModule(true)}
              className="text-[11px] font-bold text-[#397BFF] hover:text-[#77B4FF] flex items-center gap-1 transition"
            >
              <Plus className="w-3 h-3" />
              <span>+ Add Module</span>
            </button>
          </div>
          <select
            aria-label="Select Curriculum Module"
            value={selectedModuleId}
            onChange={(e) => handleModuleChange(e.target.value)}
            className="w-full bg-[#15233A] text-xs text-[#F0F5FF] font-semibold px-4 py-2.5 rounded-xl border border-[#1F2E47] outline-none focus:border-[#397BFF] transition cursor-pointer"
          >
            {modules.length === 0 ? (
              <option value="" className="bg-[#11192A]">No modules found. Click "+ Add Module" to create.</option>
            ) : (
              modules.map((m, idx) => (
                <option key={m.id} value={m.id} className="bg-[#11192A]">
                  Module {idx + 1}: {m.title}
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {/* Exactly the 5 Resource Category Selectors (Part B, Requirement 7 & 8) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { type: 'video' as const, label: '1. Videos', icon: Video, color: 'text-rose-400', count: existingResources.filter(t => t.resource_type === 'video' || t.resource_type === 'drive_video' || t.recording_url).length },
          { type: 'ppt' as const, label: '2. PPT Presentations', icon: Presentation, color: 'text-amber-400', count: existingResources.filter(t => t.resource_type === 'ppt' || t.resource_type === 'ppt_presentation' || t.ppt_url).length },
          { type: 'notes' as const, label: '3. Notes & Documents', icon: FileText, color: 'text-blue-400', count: existingResources.filter(t => t.resource_type === 'notes' || (t.resource_type !== 'interview' && t.drive_notes_link && !t.ppt_url)).length },
          { type: 'interview' as const, label: '4. Interview Questions', icon: HelpCircle, color: 'text-emerald-400', count: existingResources.filter(t => t.resource_type === 'interview' || t.resource_type === 'doc_questions').length },
          { type: 'flashcards' as const, label: '5. Flashcards', icon: BookOpen, color: 'text-purple-400', count: existingFlashcards.length },
        ].map((item) => {
          const Icon = item.icon;
          const isSelected = selectedType === item.type;

          return (
            <button
              key={item.type}
              type="button"
              onClick={() => setSelectedType(item.type)}
              className={`p-4 rounded-2xl border text-xs font-bold transition flex flex-col items-center gap-2 text-center ${isSelected
                ? 'bg-[#00A8FF] text-white border-[#00A8FF] shadow-lg shadow-[#00A8FF]/25 scale-102'
                : 'bg-[#101A2D] text-[#9BAAC2] hover:text-[#F0F5FF] border-[#1F2E47] hover:bg-[#15233A]'
                }`}
            >
              <Icon className={`w-5 h-5 ${isSelected ? 'text-white' : item.color}`} />
              <span>{item.label}</span>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${isSelected ? 'bg-white/20 text-white' : 'bg-white/5 text-[#9BAAC2]'
                }`}>
                {item.count} Records
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Creation Form Card */}
      <div className="bg-[#101A2D] border border-[#1F2E47] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="border-b border-[#1F2E47] pb-3 flex items-center justify-between">
          <div>
            <h3 className="text-base font-black text-[#F0F5FF] capitalize flex items-center gap-2">
              <span>{selectedType.toUpperCase()} Creation & Provisioning</span>
            </h3>
            <p className="text-xs text-[#9BAAC2]">
              Configuring for: <strong className="text-white">{selectedCourse?.title}</strong> • {selectedModule?.title || 'Selected Module'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveResource} className="space-y-5">

          {/* CATEGORY 5: FLASHCARDS MULTI-CARD FORM (Requirement 5) */}
          {selectedType === 'flashcards' ? (
            <div className="space-y-4">
              {/* Target Topic Selector (topics.id FK) */}
              <div className="p-4 bg-[#15233A] rounded-2xl border border-white/10 space-y-1.5">
                <label className="text-xs font-bold text-[#F0F5FF] uppercase tracking-wider font-mono block">
                  3. Target Curriculum Topic (Supabase `topics.id`)
                </label>
                <select
                  aria-label="Select Flashcards Target Topic"
                  value={selectedTopicId}
                  onChange={(e) => setSelectedTopicId(e.target.value)}
                  className="w-full bg-[#0A101D] border border-[#1F2E47] rounded-xl px-3.5 py-2.5 text-xs text-[#F0F5FF] outline-none focus:border-purple-500"
                >
                  <option value="">
                    Auto-select or create default topic in {selectedModule?.title || 'selected module'}
                  </option>
                  {moduleTopics.map((topic) => (
                    <option key={topic.id} value={topic.id}>
                      {topic.title}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[#9BAAC2]">
                  Flashcards are permanently linked to the selected topic&apos;s Supabase UUID so students can study them after refresh.
                </p>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-purple-300 uppercase font-mono block">
                  Flashcard Set / Deck Builder ({flashcardItems.length} {flashcardItems.length === 1 ? 'Card' : 'Cards'})
                </span>
                <button
                  type="button"
                  onClick={() => setFlashcardItems(prev => [
                    ...prev,
                    { id: String(Date.now()), question: '', answer: '', difficulty: 'medium' }
                  ])}
                  className="px-3 py-1.5 rounded-xl bg-purple-600/20 text-purple-300 border border-purple-500/30 text-xs font-bold flex items-center gap-1.5 hover:bg-purple-600/30 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Flashcard</span>
                </button>
              </div>

              {flashcardItems.map((item, idx) => (
                <div key={item.id} className="p-4 bg-[#15233A] rounded-2xl border border-purple-500/20 space-y-3 relative group">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-purple-500/20 text-purple-300 flex items-center justify-center text-xs font-bold font-mono">
                        {idx + 1}
                      </span>
                      <span className="text-xs font-bold text-white">Flashcard {idx + 1}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = [...flashcardItems];
                            const temp = updated[idx];
                            updated[idx] = updated[idx - 1];
                            updated[idx - 1] = temp;
                            setFlashcardItems(updated);
                          }}
                          className="text-slate-400 hover:text-white text-xs px-2 py-0.5 rounded bg-white/5 font-bold"
                          title="Move Up"
                        >
                          ↑ Up
                        </button>
                      )}
                      {idx < flashcardItems.length - 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = [...flashcardItems];
                            const temp = updated[idx];
                            updated[idx] = updated[idx + 1];
                            updated[idx + 1] = temp;
                            setFlashcardItems(updated);
                          }}
                          className="text-slate-400 hover:text-white text-xs px-2 py-0.5 rounded bg-white/5 font-bold"
                          title="Move Down"
                        >
                          ↓ Down
                        </button>
                      )}
                      {flashcardItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setFlashcardItems(prev => prev.filter(fc => fc.id !== item.id))}
                          className="text-rose-400 hover:text-rose-300 p-1 opacity-70 hover:opacity-100 transition flex items-center gap-1 text-xs"
                          title="Remove Card"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-white block mb-1">
                      Front Side / Question *
                    </label>
                    <textarea
                      rows={2}
                      required
                      placeholder="e.g. What is the difference between TCP and UDP?"
                      value={item.question}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFlashcardItems(prev => prev.map(fc => fc.id === item.id ? { ...fc, question: val } : fc));
                      }}
                      className="w-full bg-[#0A101D] border border-[#1F2E47] rounded-xl p-3 text-xs text-[#F0F5FF] outline-none focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-white block mb-1">
                      Back Side / Answer *
                    </label>
                    <textarea
                      rows={3}
                      required
                      placeholder="e.g. TCP is connection-oriented with guaranteed delivery; UDP is connectionless and lightweight for real-time streams."
                      value={item.answer}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFlashcardItems(prev => prev.map(fc => fc.id === item.id ? { ...fc, answer: val } : fc));
                      }}
                      className="w-full bg-[#0A101D] border border-[#1F2E47] rounded-xl p-3 text-xs text-[#F0F5FF] outline-none focus:border-purple-500"
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-[#9BAAC2]">Difficulty:</span>
                    {(['easy', 'medium', 'hard'] as const).map(diff => (
                      <button
                        key={diff}
                        type="button"
                        onClick={() => {
                          setFlashcardItems(prev => prev.map(fc => fc.id === item.id ? { ...fc, difficulty: diff } : fc));
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-bold uppercase transition ${item.difficulty === diff
                          ? 'bg-purple-600 text-white shadow-sm'
                          : 'bg-[#0A101D] border border-white/10 text-slate-400'
                          }`}
                      >
                        {diff}
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              {/* Release Schedule Selector for Flashcards (Immediate vs Scheduled in IST) */}
              <div className="p-4 sm:p-5 bg-[#15233A] rounded-2xl border border-white/10 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-bold text-white uppercase font-mono tracking-wider block">
                      RELEASE &amp; PUBLISHING AUTOMATION
                    </span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/5 text-[#9BAAC2] border border-white/10">
                    Mode: {releaseAction === 'release' ? 'Immediate' : 'Scheduled'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label
                    className={`p-4 rounded-2xl border-2 flex items-start gap-3.5 cursor-pointer transition-all ${
                      releaseAction === 'release'
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300 shadow-md shadow-emerald-500/10'
                        : 'bg-[#0A101D] border-white/10 text-[#9BAAC2] hover:border-white/20'
                    }`}
                  >
                    <input
                      type="radio"
                      name="release_action_flashcard"
                      checked={releaseAction === 'release'}
                      onChange={() => setReleaseAction('release')}
                      className="mt-0.5 w-4 h-4 text-emerald-500 accent-emerald-500 cursor-pointer"
                    />
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block"></span>
                        RELEASE Immediately
                      </div>
                      <div className="text-[11px] text-[#9BAAC2] mt-0.5">
                        Instantly available to enrolled students.
                      </div>
                    </div>
                  </label>

                  <label
                    className={`p-4 rounded-2xl border-2 flex items-start gap-3.5 cursor-pointer transition-all ${
                      releaseAction === 'hold'
                        ? 'bg-amber-500/15 border-amber-500/50 text-amber-300 shadow-md shadow-amber-500/10'
                        : 'bg-[#0A101D] border-white/10 text-[#9BAAC2] hover:border-white/20'
                    }`}
                  >
                    <input
                      type="radio"
                      name="release_action_flashcard"
                      checked={releaseAction === 'hold'}
                      onChange={() => setReleaseAction('hold')}
                      className="mt-0.5 w-4 h-4 text-amber-500 accent-amber-500 cursor-pointer"
                    />
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-400 inline-block"></span>
                        HOLD / Scheduled Release
                      </div>
                      <div className="text-[11px] text-[#9BAAC2] mt-0.5">
                        Hidden until scheduled timestamp arrives.
                      </div>
                    </div>
                  </label>
                </div>

                {releaseAction === 'hold' && (
                  <div className="p-4 bg-[#0A101D] rounded-2xl border border-white/10 space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-white/5">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-amber-400" />
                        Automated Release Schedule
                      </span>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#00A3FF]/20 text-[#00A3FF] border border-[#00A3FF]/40">
                        Timezone: Asia/Kolkata (IST)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[11px] font-semibold text-[#9BAAC2] block mb-1">
                          Release Date *
                        </label>
                        <input
                          type="date"
                          value={scheduleDate}
                          onChange={(e) => setScheduleDate(e.target.value)}
                          className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3 py-2 text-xs text-[#F0F5FF] outline-none focus:border-[#397BFF]"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-[#9BAAC2] block mb-1">
                          Release Time (IST) *
                        </label>
                        <div className="flex items-center gap-2">
                          <select
                            aria-label="Select Flashcard Release Hour"
                            value={scheduleHour}
                            onChange={(e) => setScheduleHour(e.target.value)}
                            className="bg-[#15233A] border border-[#1F2E47] rounded-xl px-2.5 py-2 text-xs text-[#F0F5FF] outline-none focus:border-[#397BFF]"
                          >
                            {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map(h => (
                              <option key={h} value={h} className="bg-[#11192A]">{h}</option>
                            ))}
                          </select>
                          <span className="text-white font-bold">:</span>
                          <select
                            aria-label="Select Flashcard Release Minute"
                            value={scheduleMinute}
                            onChange={(e) => setScheduleMinute(e.target.value)}
                            className="bg-[#15233A] border border-[#1F2E47] rounded-xl px-2.5 py-2 text-xs text-[#F0F5FF] outline-none focus:border-[#397BFF]"
                          >
                            {['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'].map(m => (
                              <option key={m} value={m} className="bg-[#11192A]">{m}</option>
                            ))}
                          </select>

                          <div className="flex items-center rounded-xl bg-[#15233A] border border-[#1F2E47] p-0.5">
                            <button
                              type="button"
                              onClick={() => setSchedulePeriod('AM')}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${schedulePeriod === 'AM' ? 'bg-[#00A3FF] text-white shadow-sm' : 'text-[#9BAAC2] hover:text-white'
                                }`}
                            >
                              AM
                            </button>
                            <button
                              type="button"
                              onClick={() => setSchedulePeriod('PM')}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${schedulePeriod === 'PM' ? 'bg-[#00A3FF] text-white shadow-sm' : 'text-[#9BAAC2] hover:text-white'
                                }`}
                            >
                              PM
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="text-[11px] text-[#9BAAC2] font-mono bg-white/5 p-2 rounded-lg">
                      Scheduled Availability: <strong className="text-white">{scheduleDate} at {scheduleHour}:{scheduleMinute} {schedulePeriod} (IST)</strong>.
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setFlashcardItems(prev => [
                    ...prev,
                    { id: String(Date.now()), question: '', answer: '', difficulty: 'medium' }
                  ])}
                  className="px-4 py-2 rounded-xl bg-purple-600/20 text-purple-300 border border-purple-500/30 text-xs font-bold flex items-center gap-1.5 hover:bg-purple-600/30 transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Another Flashcard</span>
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-[#00A8FF] text-white text-xs font-black shadow-lg shadow-purple-600/25 hover:opacity-95 transition disabled:opacity-50 flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSubmitting ? 'Saving to Supabase...' : `Save ${flashcardItems.length} Flashcard(s) to Supabase`}</span>
                </button>
              </div>
            </div>
          ) : (
            /* STANDARD RESOURCE CATEGORIES (1: Videos, 2: PPT, 3: Notes, 4: Interview) */
            <>
              {/* Title & Date */}
              {!(selectedType === 'interview' && interviewMode === 'qa') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-[#F0F5FF] block mb-1">
                      Resource Title <span className="text-[#397BFF]">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Distributed Consensus & Raft Architecture"
                      value={topicTitle}
                      onChange={(e) => setTopicTitle(e.target.value)}
                      className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-4 py-2.5 text-xs text-[#F0F5FF] outline-none focus:border-[#397BFF]"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#F0F5FF] block mb-1">Curriculum Class Date *</label>
                    <input
                      type="date"
                      required
                      value={classDate}
                      onChange={(e) => setClassDate(e.target.value)}
                      className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-4 py-2.5 text-xs text-[#F0F5FF] outline-none focus:border-[#397BFF]"
                    />
                  </div>
                </div>
              )}

              {/* Description */}
              {!(selectedType === 'interview' && interviewMode === 'qa') && (
                <div>
                  <label className="text-xs font-bold text-[#F0F5FF] block mb-1">Description / Syllabus Notes</label>
                  <textarea
                    rows={2}
                    placeholder="Outline key learning outcomes and competencies for students..."
                    value={topicDesc}
                    onChange={(e) => setTopicDesc(e.target.value)}
                    className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl p-3 text-xs text-[#F0F5FF] outline-none focus:border-[#397BFF]"
                  />
                </div>
              )}

              {/* 1. VIDEOS FORM */}
              {selectedType === 'video' && (
                <div className="p-4 bg-[#15233A] rounded-2xl border border-rose-500/20 space-y-3">
                  <label className="text-xs font-bold text-rose-300 block flex items-center gap-1.5">
                    <Video className="w-4 h-4 text-rose-400" />
                    Video Recording URL (Google Drive, YouTube, Vimeo, or MP4) *
                  </label>
                  <input
                    type="url"
                    required
                    placeholder="https://drive.google.com/file/d/.../view or https://www.youtube.com/watch?v=..."
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    className="w-full bg-[#0A101D] border border-[#1F2E47] rounded-xl px-4 py-2.5 text-xs text-[#F0F5FF] outline-none focus:border-rose-500 font-mono"
                  />
                  <p className="text-[11px] text-[#9BAAC2]">
                    The SkillNova Resource Resolver automatically converts Drive links to in-page iframe preview players and protects external redirect icons.
                  </p>
                </div>
              )}

              {/* 2. PPT PRESENTATIONS & SLIDE RESTRICTION CONTROLS (Requirement 9) */}
              {selectedType === 'ppt' && (
                <div className="p-4 bg-[#15233A] rounded-2xl border border-amber-500/20 space-y-4">
                  <div>
                    <label className="text-xs font-bold text-amber-300 block flex items-center gap-1.5 mb-1">
                      <Presentation className="w-4 h-4 text-amber-400" />
                      PPT Presentation URL (Google Slides, Drive preview, Office Web Apps) *
                    </label>
                    <input
                      type="url"
                      required
                      placeholder="https://docs.google.com/presentation/d/.../edit or public .pptx link"
                      value={pptUrl}
                      onChange={(e) => setPptUrl(e.target.value)}
                      className="w-full bg-[#0A101D] border border-[#1F2E47] rounded-xl px-4 py-2.5 text-xs text-[#F0F5FF] outline-none focus:border-amber-500 font-mono"
                    />
                  </div>

                  {/* Slide Range Restriction Controls */}
                  <div className="p-4 rounded-xl bg-[#0A101D] border border-amber-500/30 space-y-3">
                    <span className="text-xs font-mono font-bold text-amber-400 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" />
                      Slide Restriction Controls (Allocated Slide Permissions)
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="text-[11px] text-[#9BAAC2] block mb-1">Total Deck Slides *</label>
                        <input
                          type="number"
                          min={1}
                          required
                          value={pptTotalSlides}
                          onChange={(e) => setPptTotalSlides(parseInt(e.target.value, 10) || 1)}
                          className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-[#9BAAC2] block mb-1">Starting Slide *</label>
                        <input
                          type="number"
                          min={1}
                          required
                          value={pptSlideStart}
                          onChange={(e) => setPptSlideStart(parseInt(e.target.value, 10) || 1)}
                          className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-[#9BAAC2] block mb-1">Ending Slide *</label>
                        <input
                          type="number"
                          min={1}
                          required
                          value={pptSlideEnd}
                          onChange={(e) => setPptSlideEnd(parseInt(e.target.value, 10) || 1)}
                          className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3 py-2 text-xs text-white"
                        />
                      </div>
                    </div>
                    <div className="text-[11px] text-[#9BAAC2] font-mono">
                      Student Access Scope: Slides <strong className="text-amber-400">{pptSlideStart}</strong> to <strong className="text-amber-400">{pptSlideEnd}</strong> are accessible. Remaining slides outside this range are restricted.
                    </div>
                  </div>
                </div>
              )}

              {/* 3. NOTES & DOCUMENTS & PAGE RESTRICTION CONTROLS (Requirement 9) */}
              {selectedType === 'notes' && (
                <div className="p-4 bg-[#15233A] rounded-2xl border border-blue-500/20 space-y-4">
                  <div>
                    <label className="text-xs font-bold text-blue-300 block flex items-center gap-1.5 mb-1">
                      <FileText className="w-4 h-4 text-blue-400" />
                      Notes & Document URL (Google Docs, Drive preview, PDF) *
                    </label>
                    <input
                      type="url"
                      required
                      placeholder="https://docs.google.com/document/d/... or Google Drive PDF link"
                      value={notesDocUrl}
                      onChange={(e) => setNotesDocUrl(e.target.value)}
                      className="w-full bg-[#0A101D] border border-[#1F2E47] rounded-xl px-4 py-2.5 text-xs text-[#F0F5FF] outline-none focus:border-blue-500 font-mono"
                    />
                  </div>

                  {/* Document Page Range Controls */}
                  <div className="p-4 rounded-xl bg-[#0A101D] border border-blue-500/30 space-y-3">
                    <span className="text-xs font-mono font-bold text-blue-400 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" />
                      Document Page Restrictions
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="text-[11px] text-[#9BAAC2] block mb-1">Total Document Pages *</label>
                        <input
                          type="number"
                          min={1}
                          required
                          value={notesTotalPages}
                          onChange={(e) => setNotesTotalPages(parseInt(e.target.value, 10) || 1)}
                          className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-[#9BAAC2] block mb-1">Starting Page *</label>
                        <input
                          type="number"
                          min={1}
                          required
                          value={notesPageStart}
                          onChange={(e) => setNotesPageStart(parseInt(e.target.value, 10) || 1)}
                          className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-[#9BAAC2] block mb-1">Ending Page *</label>
                        <input
                          type="number"
                          min={1}
                          required
                          value={notesPageEnd}
                          onChange={(e) => setNotesPageEnd(parseInt(e.target.value, 10) || 1)}
                          className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3 py-2 text-xs text-white"
                        />
                      </div>
                    </div>
                    <div className="text-[11px] text-[#9BAAC2] font-mono">
                      Student Access Scope: Pages <strong className="text-blue-400">{notesPageStart}</strong> to <strong className="text-blue-400">{notesPageEnd}</strong> (Total {notesTotalPages} pages).
                    </div>
                  </div>
                </div>
              )}

              {/* 4. INTERVIEW QUESTIONS & WORKFLOW (Requirement 6 & 9) */}
              {selectedType === 'interview' && (
                <div className="p-4 bg-[#15233A] rounded-2xl border border-emerald-500/20 space-y-4">
                  {/* Mode Selector */}
                  <div className="flex flex-wrap items-center gap-2 pb-2 border-b border-[#1F2E47]">
                    <button
                      type="button"
                      onClick={() => setInterviewMode('qa')}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${interviewMode === 'qa'
                        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                        : 'bg-[#0A101D] text-[#9BAAC2] hover:text-white border border-white/5'
                        }`}
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>Text-Based Q&A Editor (5s Countdown)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setInterviewMode('doc')}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${interviewMode === 'doc'
                        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                        : 'bg-[#0A101D] text-[#9BAAC2] hover:text-white border border-white/5'
                        }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Document / PDF Resource</span>
                    </button>
                  </div>

                  {interviewMode === 'qa' ? (
                    /* Structured Q&A Editor */
                    <div className="space-y-4">
                      {/* Target Topic Selector (topics.id FK) */}
                      <div className="p-3.5 bg-[#0A101D] rounded-2xl border border-emerald-500/20 space-y-1.5">
                        <label className="text-xs font-bold text-emerald-300 uppercase tracking-wider font-mono block">
                          3. Target Curriculum Topic (`topics.id`)
                        </label>
                        <select
                          aria-label="Select Interview Target Topic"
                          value={selectedTopicId}
                          onChange={(e) => setSelectedTopicId(e.target.value)}
                          className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3.5 py-2 text-xs text-[#F0F5FF] outline-none focus:border-emerald-500"
                        >
                          <option value="">
                            Auto-select or create topic in {selectedModule?.title || 'selected module'}
                          </option>
                          {moduleTopics.map((topic) => (
                            <option key={topic.id} value={topic.id}>
                              {topic.title}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-emerald-300 uppercase font-mono block">
                          Text-Based Interview Questions ({interviewQAList.length} {interviewQAList.length === 1 ? 'Question' : 'Questions'})
                        </span>
                        <button
                          type="button"
                          onClick={() => setInterviewQAList(prev => [
                            ...prev,
                            { id: String(Date.now()), question: '', answer: '', roleCategory: 'Full Stack Engineer' }
                          ])}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-600/30 transition"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Question</span>
                        </button>
                      </div>

                      {interviewQAList.map((item, idx) => (
                        <div key={item.id} className="p-4 bg-[#0A101D] rounded-2xl border border-emerald-500/30 space-y-3 relative group">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-xs font-bold font-mono">
                                {idx + 1}
                              </span>
                              <span className="text-xs font-bold text-white">Interview Question {idx + 1}</span>
                            </div>

                            {interviewQAList.length > 1 && (
                              <button
                                type="button"
                                onClick={() => setInterviewQAList(prev => prev.filter(q => q.id !== item.id))}
                                className="text-rose-400 hover:text-rose-300 p-1 opacity-70 hover:opacity-100 transition flex items-center gap-1 text-xs"
                                title="Remove Question"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Remove Question</span>
                              </button>
                            )}
                          </div>

                          <div>
                            <label className="text-xs font-bold text-white block mb-1">
                              1. Question Field *
                            </label>
                            <textarea
                              rows={2}
                              required={interviewMode === 'qa'}
                              placeholder="e.g. How does the event loop prioritize microtasks over macrotasks?"
                              value={item.question}
                              onChange={(e) => {
                                const val = e.target.value;
                                setInterviewQAList(prev => prev.map(q => q.id === item.id ? { ...q, question: val } : q));
                              }}
                              className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl p-3 text-xs text-[#F0F5FF] outline-none focus:border-emerald-500"
                            />
                          </div>

                          <div>
                            <label className="text-xs font-bold text-white block mb-1">
                              2. Answer Field *
                            </label>
                            <textarea
                              rows={3}
                              required={interviewMode === 'qa'}
                              placeholder="e.g. Microtask queue (Promises, mutation observer) is drained completely between each macrotask tick before repaint..."
                              value={item.answer}
                              onChange={(e) => {
                                const val = e.target.value;
                                setInterviewQAList(prev => prev.map(q => q.id === item.id ? { ...q, answer: val } : q));
                              }}
                              className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl p-3 text-xs text-[#F0F5FF] outline-none focus:border-emerald-500"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] text-[#9BAAC2] block mb-1">Role / Tech Domain Category</label>
                            <input
                              type="text"
                              placeholder="e.g. Full Stack Engineer, Frontend, System Design"
                              value={item.roleCategory}
                              onChange={(e) => {
                                const val = e.target.value;
                                setInterviewQAList(prev => prev.map(q => q.id === item.id ? { ...q, roleCategory: val } : q));
                              }}
                              className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-emerald-500"
                            />
                          </div>
                        </div>
                      ))}

                      <div className="flex items-center justify-start pt-1">
                        <button
                          type="button"
                          onClick={() => setInterviewQAList(prev => [
                            ...prev,
                            { id: String(Date.now()), question: '', answer: '', roleCategory: 'Full Stack Engineer' }
                          ])}
                          className="px-4 py-2 rounded-xl bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-600/30 transition"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Add Another Question</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Document / PDF Cheat Sheet Form */
                    <div className="space-y-4">
                      <div>
                        <label className="text-xs font-bold text-emerald-300 block flex items-center gap-1.5 mb-1">
                          <HelpCircle className="w-4 h-4 text-emerald-400" />
                          Interview Question Document URL (Google Docs, Drive PDF, Cheat Sheet) *
                        </label>
                        <input
                          type="url"
                          required={interviewMode === 'doc'}
                          placeholder="https://docs.google.com/document/d/... or Drive PDF link"
                          value={interviewDocUrl}
                          onChange={(e) => setInterviewDocUrl(e.target.value)}
                          className="w-full bg-[#0A101D] border border-[#1F2E47] rounded-xl px-4 py-2.5 text-xs text-[#F0F5FF] outline-none focus:border-emerald-500 font-mono"
                        />
                      </div>

                      {/* Interview Page Range Controls */}
                      <div className="p-4 rounded-xl bg-[#0A101D] border border-emerald-500/30 space-y-3">
                        <span className="text-xs font-mono font-bold text-emerald-400 flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5" />
                          Interview Sheet Page Restrictions
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="text-[11px] text-[#9BAAC2] block mb-1">Total Document Pages *</label>
                            <input
                              type="number"
                              min={1}
                              required={interviewMode === 'doc'}
                              value={interviewTotalPages}
                              onChange={(e) => setInterviewTotalPages(parseInt(e.target.value, 10) || 1)}
                              className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3 py-2 text-xs text-white"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] text-[#9BAAC2] block mb-1">Starting Page *</label>
                            <input
                              type="number"
                              min={1}
                              required={interviewMode === 'doc'}
                              value={interviewPageStart}
                              onChange={(e) => setInterviewPageStart(parseInt(e.target.value, 10) || 1)}
                              className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3 py-2 text-xs text-white"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] text-[#9BAAC2] block mb-1">Ending Page *</label>
                            <input
                              type="number"
                              min={1}
                              required={interviewMode === 'doc'}
                              value={interviewPageEnd}
                              onChange={(e) => setInterviewPageEnd(parseInt(e.target.value, 10) || 1)}
                              className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3 py-2 text-xs text-white"
                            />
                          </div>
                        </div>
                        <div className="text-[11px] text-[#9BAAC2] font-mono">
                          Allocated Scope: Pages <strong className="text-emerald-400">{interviewPageStart}</strong> to <strong className="text-emerald-400">{interviewPageEnd}</strong> of {interviewTotalPages}.
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Release Schedule Selector (Immediate vs Scheduled in IST) */}
              <div className="p-4 sm:p-5 bg-[#15233A] rounded-2xl border border-white/10 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-bold text-white uppercase font-mono tracking-wider block">
                      RELEASE &amp; PUBLISHING AUTOMATION
                    </span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/5 text-[#9BAAC2] border border-white/10">
                    Mode: {releaseAction === 'release' ? 'Immediate' : 'Scheduled'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label
                    className={`p-4 rounded-2xl border-2 flex items-start gap-3.5 cursor-pointer transition-all ${releaseAction === 'release'
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300 shadow-md shadow-emerald-500/10'
                      : 'bg-[#0A101D] border-white/10 text-[#9BAAC2] hover:border-white/20'
                      }`}
                  >
                    <input
                      type="radio"
                      name="release_action"
                      checked={releaseAction === 'release'}
                      onChange={() => setReleaseAction('release')}
                      className="mt-0.5 w-4 h-4 text-emerald-500 accent-emerald-500 cursor-pointer"
                    />
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block"></span>
                        RELEASE Immediately
                      </div>
                      <div className="text-[11px] text-[#9BAAC2] mt-0.5">
                        Instantly available to enrolled students.
                      </div>
                    </div>
                  </label>

                  <label
                    className={`p-4 rounded-2xl border-2 flex items-start gap-3.5 cursor-pointer transition-all ${releaseAction === 'hold'
                      ? 'bg-amber-500/15 border-amber-500/50 text-amber-300 shadow-md shadow-amber-500/10'
                      : 'bg-[#0A101D] border-white/10 text-[#9BAAC2] hover:border-white/20'
                      }`}
                  >
                    <input
                      type="radio"
                      name="release_action"
                      checked={releaseAction === 'hold'}
                      onChange={() => setReleaseAction('hold')}
                      className="mt-0.5 w-4 h-4 text-amber-500 accent-amber-500 cursor-pointer"
                    />
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-400 inline-block"></span>
                        HOLD / Scheduled Release
                      </div>
                      <div className="text-[11px] text-[#9BAAC2] mt-0.5">
                        Hidden until scheduled timestamp arrives.
                      </div>
                    </div>
                  </label>
                </div>

                {releaseAction === 'hold' && (
                  <div className="p-4 bg-[#0A101D] rounded-2xl border border-white/10 space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-white/5">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-amber-400" />
                        Automated Release Schedule
                      </span>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#00A3FF]/20 text-[#00A3FF] border border-[#00A3FF]/40">
                        Timezone: Asia/Kolkata (IST)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[11px] font-semibold text-[#9BAAC2] block mb-1">
                          Release Date *
                        </label>
                        <input
                          type="date"
                          value={scheduleDate}
                          onChange={(e) => setScheduleDate(e.target.value)}
                          className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3 py-2 text-xs text-[#F0F5FF] outline-none focus:border-[#397BFF]"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-[#9BAAC2] block mb-1">
                          Release Time (IST) *
                        </label>
                        <div className="flex items-center gap-2">
                          <select
                            aria-label="Select Release Hour"
                            value={scheduleHour}
                            onChange={(e) => setScheduleHour(e.target.value)}
                            className="bg-[#15233A] border border-[#1F2E47] rounded-xl px-2.5 py-2 text-xs text-[#F0F5FF] outline-none focus:border-[#397BFF]"
                          >
                            {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map(h => (
                              <option key={h} value={h} className="bg-[#11192A]">{h}</option>
                            ))}
                          </select>
                          <span className="text-white font-bold">:</span>
                          <select
                            aria-label="Select Release Minute"
                            value={scheduleMinute}
                            onChange={(e) => setScheduleMinute(e.target.value)}
                            className="bg-[#15233A] border border-[#1F2E47] rounded-xl px-2.5 py-2 text-xs text-[#F0F5FF] outline-none focus:border-[#397BFF]"
                          >
                            {['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'].map(m => (
                              <option key={m} value={m} className="bg-[#11192A]">{m}</option>
                            ))}
                          </select>

                          <div className="flex items-center rounded-xl bg-[#15233A] border border-[#1F2E47] p-0.5">
                            <button
                              type="button"
                              onClick={() => setSchedulePeriod('AM')}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${schedulePeriod === 'AM' ? 'bg-[#00A3FF] text-white shadow-sm' : 'text-[#9BAAC2] hover:text-white'
                                }`}
                            >
                              AM
                            </button>
                            <button
                              type="button"
                              onClick={() => setSchedulePeriod('PM')}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${schedulePeriod === 'PM' ? 'bg-[#00A3FF] text-white shadow-sm' : 'text-[#9BAAC2] hover:text-white'
                                }`}
                            >
                              PM
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="text-[11px] text-[#9BAAC2] font-mono bg-white/5 p-2 rounded-lg">
                      Scheduled Availability: <strong className="text-white">{scheduleDate} at {scheduleHour}:{scheduleMinute} {schedulePeriod} (IST)</strong>.
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 flex items-center justify-end">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-8 py-3 rounded-xl bg-gradient-to-r from-[#176BFF] to-[#00A3FF] hover:opacity-95 text-white text-xs font-black shadow-lg shadow-[#00A3FF]/25 flex items-center gap-2 transition hover:scale-102 disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSubmitting ? 'Saving to Database...' : `Save & Publish ${selectedType.toUpperCase()}`}</span>
                </button>
              </div>
            </>
          )}
        </form>
      </div>

      {/* Previously Added Resources for Current Type */}
      <div className="bg-[#101A2D] border border-[#1F2E47] rounded-3xl p-6 sm:p-8 shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#1F2E47]">
          <h3 className="text-base font-bold text-[#F0F5FF] flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#397BFF]" />
            Existing {selectedType.toUpperCase()} Resources in Selected Module
          </h3>
          <span className="text-xs text-[#9BAAC2]">
            Synchronized with Supabase
          </span>
        </div>

        {selectedType === 'flashcards' ? (
          /* Flashcards List */
          <div className="space-y-3">
            {existingFlashcards.length === 0 ? (
              <div className="p-8 text-center text-[#9BAAC2] text-xs">
                No flashcards created yet for this track. Use the form above to add Q&A cards.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {existingFlashcards.map(fc => {
                  const isLive = fc.release_status === 'released' || (fc.is_published && fc.release_status !== 'held' && fc.release_status !== 'hold' && fc.release_status !== 'scheduled');

                  return (
                    <div key={fc.id} className="p-4 rounded-2xl bg-[#15233A] border border-white/5 space-y-2 relative group hover:border-purple-500/30 transition">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-purple-500/20 text-purple-300">
                            {fc.difficulty || 'Medium'}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                            isLive
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                          }`}>
                            {isLive ? 'Released' : 'Scheduled / Held'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={async () => {
                              const newStatus = isLive ? 'held' : 'released';
                              try {
                                await dataService.updateFlashcard(fc.id, {
                                  release_status: newStatus,
                                  is_published: newStatus === 'released',
                                  released_at: newStatus === 'released' ? new Date().toISOString() : undefined
                                });
                                loadData();
                                setFeedback({
                                  type: 'success',
                                  message: `Flashcard ${newStatus === 'released' ? 'released immediately to students' : 'put on hold'}.`
                                });
                                setTimeout(() => setFeedback(null), 3000);
                              } catch (err: any) {
                                setFeedback({ type: 'error', message: err?.message || 'Failed to update flashcard status.' });
                              }
                            }}
                            className={`px-2.5 py-1 rounded-xl text-xs font-bold transition ${
                              isLive
                                ? 'bg-amber-500/10 text-amber-300 border border-amber-500/30 hover:bg-amber-500/20'
                                : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20'
                            }`}
                          >
                            {isLive ? 'Hold' : 'Release Now'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingFlashcard(fc);
                              setEditFcQuestion(fc.question);
                              setEditFcAnswer(fc.answer);
                              setEditFcDifficulty(fc.difficulty || 'medium');
                              const isScheduled = fc.release_status === 'scheduled';
                              const isHeld = fc.release_status === 'held' || fc.release_status === 'hold';
                              const live = fc.release_status === 'released' || (fc.is_published && !isHeld && !isScheduled);
                              setEditFcReleaseAction(live ? 'release' : 'hold');
                              if (fc.scheduled_release_at) {
                                try {
                                  const istStr = new Date(fc.scheduled_release_at).toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });
                                  const istD = new Date(istStr);
                                  const yyyy = istD.getFullYear();
                                  const mm = String(istD.getMonth() + 1).padStart(2, '0');
                                  const dd = String(istD.getDate()).padStart(2, '0');
                                  setEditFcScheduleDate(`${yyyy}-${mm}-${dd}`);
                                  let h = istD.getHours();
                                  const p = h >= 12 ? 'PM' : 'AM';
                                  h = h % 12 || 12;
                                  setEditFcScheduleHour(String(h).padStart(2, '0'));
                                  setEditFcScheduleMinute(String(Math.floor(istD.getMinutes() / 5) * 5).padStart(2, '0'));
                                  setEditFcSchedulePeriod(p);
                                } catch {
                                  setEditFcScheduleDate(new Date().toISOString().split('T')[0]);
                                }
                              } else {
                                setEditFcScheduleDate(new Date().toISOString().split('T')[0]);
                              }
                            }}
                            className="text-blue-400 hover:text-blue-300 p-1 opacity-70 hover:opacity-100 transition"
                            title="Edit Card"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (window.confirm("Delete this flashcard?")) {
                                try {
                                  await dataService.deleteFlashcard(fc.id);
                                  loadData();
                                  setFeedback({ type: 'success', message: 'Flashcard deleted permanently from Supabase.' });
                                  setTimeout(() => setFeedback(null), 3000);
                                } catch (err: any) {
                                  setFeedback({ type: 'error', message: err?.message || 'Failed to delete flashcard.' });
                                }
                              }
                            }}
                            className="text-rose-400 hover:text-rose-300 p-1 opacity-70 hover:opacity-100 transition"
                            title="Delete Card"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <h5 className="text-xs font-bold text-white">Q: {fc.question}</h5>
                      <p className="text-[11px] text-slate-300">A: {fc.answer}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Standard Resource List (and Structured Interviews if Interview is selected) */
          <div className="space-y-4">
            {/* If Interview questions selected, also show structured Q&A cards */}
            {selectedType === 'interview' && existingInterviews.length > 0 && (
              <div className="space-y-3 pb-4 border-b border-white/5">
                <span className="text-xs font-bold text-emerald-300 uppercase font-mono block">
                  Interactive Q&A Items ({existingInterviews.length})
                </span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {existingInterviews.map((iq) => {
                    const isLive = iq.release_status === 'released' || iq.is_published !== false;
                    return (
                      <div key={iq.id} className="p-4 rounded-2xl bg-[#15233A] border border-white/5 space-y-2 relative group hover:border-emerald-500/30 transition">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300">
                              {iq.role_category || 'Full Stack'}
                            </span>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${isLive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-300'
                              }`}>
                              {isLive ? 'Released' : 'Held / Scheduled'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={async () => {
                                const next = isLive ? 'held' : 'released';
                                try {
                                  await dataService.updateInterviewQuestion(iq.id, {
                                    release_status: next,
                                    is_published: next === 'released'
                                  });
                                  loadData();
                                } catch (err: any) {
                                  setFeedback({ type: 'error', message: err?.message || 'Failed to update interview question status.' });
                                }
                              }}
                              className="text-xs font-bold px-2 py-0.5 rounded bg-white/5 hover:bg-white/10 text-white transition"
                            >
                              {isLive ? 'Hold' : 'Release'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingInterview(iq);
                                setEditIqQuestion(iq.question);
                                setEditIqAnswer(iq.model_answer || iq.answer || '');
                                setEditIqRole(iq.role_category || 'Full Stack Engineer');
                              }}
                              className="text-blue-400 hover:text-blue-300 p-1 opacity-70 hover:opacity-100 transition"
                              title="Edit Question"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                if (window.confirm("Delete this interview question?")) {
                                  try {
                                    await dataService.deleteInterviewQuestion(iq.id);
                                    loadData();
                                    setFeedback({ type: 'success', message: 'Interview question deleted from Supabase.' });
                                    setTimeout(() => setFeedback(null), 3000);
                                  } catch (err: any) {
                                    setFeedback({ type: 'error', message: err?.message || 'Failed to delete interview question.' });
                                  }
                                }
                              }}
                              className="text-rose-400 hover:text-rose-300 p-1 opacity-70 hover:opacity-100 transition"
                              title="Delete Question"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <h5 className="text-xs font-bold text-white">Q: {iq.question}</h5>
                        <p className="text-[11px] text-slate-300 line-clamp-2">A: {iq.model_answer || iq.answer}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {currentFilteredResources.length === 0 && (selectedType !== 'interview' || existingInterviews.length === 0) ? (
              <div className="p-8 text-center text-[#9BAAC2] text-xs">
                No {selectedType.toUpperCase()} resources added yet for this module.
              </div>
            ) : (
              currentFilteredResources.map((topic) => {
                const isLive = topic.release_status === 'released' || topic.is_published;

                return (
                  <div
                    key={topic.id}
                    className="p-4 rounded-2xl bg-[#15233A] border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-white/20 transition"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase font-mono ${isLive
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                            }`}
                        >
                          {isLive ? 'Released' : 'Scheduled / Held'}
                        </span>
                        {topic.doc_page_range && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-blue-500/20 text-blue-300 border border-blue-500/30">
                            {topic.doc_page_range}
                          </span>
                        )}
                        {topic.total_slides && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            Slides {topic.slide_start || 1}–{topic.slide_end || topic.total_slides} of {topic.total_slides}
                          </span>
                        )}
                      </div>
                      <h4 className="text-xs font-bold text-white">{topic.title}</h4>
                      <p className="text-[11px] text-[#9BAAC2] line-clamp-1">{topic.description}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={async () => {
                          const newStatus = isLive ? 'held' : 'released';
                          await dataService.updateTopic(topic.id, {
                            release_status: newStatus,
                            is_published: newStatus === 'released',
                            released_at: newStatus === 'released' ? new Date().toISOString() : undefined
                          });
                          loadData();
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${isLive
                          ? 'bg-amber-500/10 text-amber-300 border border-amber-500/30 hover:bg-amber-500/20'
                          : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20'
                          }`}
                      >
                        {isLive ? 'Hold' : 'Release Now'}
                      </button>

                      <button
                        onClick={() => {
                          setEditingTopic(topic);
                          setEditTopicTitle(topic.title);
                          setEditTopicDesc(topic.description || '');
                          setEditTopicUrl(topic.recording_link || topic.recording_url || topic.ppt_url || topic.drive_notes_link || topic.doc_url || '');

                          const isScheduled = topic.release_status === 'scheduled' || topic.release_mode === 'scheduled';
                          setEditReleaseAction(isScheduled ? 'hold' : 'release');
                          if (topic.scheduled_release_at) {
                            try {
                              const istStr = new Date(topic.scheduled_release_at).toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });
                              const istD = new Date(istStr);
                              const yyyy = istD.getFullYear();
                              const mm = String(istD.getMonth() + 1).padStart(2, '0');
                              const dd = String(istD.getDate()).padStart(2, '0');
                              setEditScheduleDate(`${yyyy}-${mm}-${dd}`);
                              let h = istD.getHours();
                              const p = h >= 12 ? 'PM' : 'AM';
                              h = h % 12 || 12;
                              setEditScheduleHour(String(h).padStart(2, '0'));
                              setEditScheduleMinute(String(istD.getMinutes()).padStart(2, '0'));
                              setEditSchedulePeriod(p);
                            } catch {
                              const todayStr = new Date().toISOString().split('T')[0];
                              setEditScheduleDate(todayStr);
                              setEditScheduleHour('10');
                              setEditScheduleMinute('00');
                              setEditSchedulePeriod('AM');
                            }
                          } else {
                            const todayStr = new Date().toISOString().split('T')[0];
                            setEditScheduleDate(todayStr);
                            setEditScheduleHour('10');
                            setEditScheduleMinute('00');
                            setEditSchedulePeriod('AM');
                          }
                        }}
                        className="p-2 rounded-xl bg-white/5 hover:bg-blue-500/20 text-blue-400 border border-white/5 hover:border-blue-500/30 transition"
                        title="Edit Resource"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={async () => {
                          if (window.confirm(`Delete resource "${topic.title}"?`)) {
                            await dataService.deleteTopic(topic.id);
                            loadData();
                          }
                        }}
                        className="p-2 rounded-xl bg-white/5 hover:bg-rose-500/20 text-rose-400 border border-white/5 hover:border-rose-500/30 transition"
                        title="Delete Resource"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Edit Topic Modal */}
      {editingTopic && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md p-3 sm:p-6 flex items-center justify-center overflow-hidden animate-fadeIn"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingTopic(null);
          }}
        >
          <div className="bg-[#101A2D] rounded-3xl border border-[#1F2E47] max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl relative animate-scaleUp">
            <div className="flex items-center justify-between border-b border-[#1F2E47] pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-[#397BFF]" />
                Edit Resource Details
              </h3>
              <button onClick={() => setEditingTopic(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-[#F0F5FF] block mb-1">Title *</label>
                <input
                  type="text"
                  value={editTopicTitle}
                  onChange={(e) => setEditTopicTitle(e.target.value)}
                  className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#397BFF]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#F0F5FF] block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editTopicDesc}
                  onChange={(e) => setEditTopicDesc(e.target.value)}
                  className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl p-3 text-xs text-white outline-none focus:border-[#397BFF]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#F0F5FF] block mb-1">Resource Link / URL</label>
                <input
                  type="url"
                  value={editTopicUrl}
                  onChange={(e) => setEditTopicUrl(e.target.value)}
                  className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-[#397BFF] font-mono"
                />
              </div>
            </div>

            {/* RELEASE & PUBLISHING AUTOMATION inside Edit Modal */}
            <div className="p-4 bg-[#15233A] rounded-2xl border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white uppercase font-mono flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-400" />
                  RELEASE &amp; PUBLISHING AUTOMATION
                </span>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${editingTopic.release_status === 'scheduled'
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  }`}>
                  Current: {editingTopic.release_status?.toUpperCase() || 'RELEASED'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label
                  className={`p-3 rounded-xl border flex items-start gap-3 cursor-pointer transition ${editReleaseAction === 'release'
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-bold'
                    : 'bg-[#0A101D] border-white/5 text-[#9BAAC2]'
                    }`}
                >
                  <input
                    type="radio"
                    name="edit_release_action"
                    checked={editReleaseAction === 'release'}
                    onChange={() => setEditReleaseAction('release')}
                    className="mt-0.5 w-4 h-4 text-emerald-500 accent-emerald-500"
                  />
                  <div>
                    <div className="text-xs font-bold text-white">RELEASE Immediately</div>
                    <div className="text-[10px] text-[#9BAAC2]">Instantly available to enrolled students</div>
                  </div>
                </label>

                <label
                  className={`p-3 rounded-xl border flex items-start gap-3 cursor-pointer transition ${editReleaseAction === 'hold'
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 font-bold'
                    : 'bg-[#0A101D] border-white/5 text-[#9BAAC2]'
                    }`}
                >
                  <input
                    type="radio"
                    name="edit_release_action"
                    checked={editReleaseAction === 'hold'}
                    onChange={() => setEditReleaseAction('hold')}
                    className="mt-0.5 w-4 h-4 text-amber-500 accent-amber-500"
                  />
                  <div>
                    <div className="text-xs font-bold text-white">HOLD / Scheduled Release</div>
                    <div className="text-[10px] text-[#9BAAC2]">Hidden until scheduled timestamp arrives</div>
                  </div>
                </label>
              </div>

              {editReleaseAction === 'hold' && (
                <div className="p-3 bg-[#0A101D] rounded-xl border border-white/10 space-y-3">
                  <div className="flex items-center justify-between pb-1.5 border-b border-white/5">
                    <span className="text-[11px] font-bold text-white flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-400" />
                      Scheduled Publishing Time
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#00A3FF]/20 text-[#00A3FF] border border-[#00A3FF]/40">
                      Timezone: Asia/Kolkata (IST)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-semibold text-[#9BAAC2] block mb-1">
                        Release Date *
                      </label>
                      <input
                        type="date"
                        value={editScheduleDate}
                        onChange={(e) => setEditScheduleDate(e.target.value)}
                        className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3 py-2 text-xs text-[#F0F5FF] outline-none focus:border-[#397BFF]"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-semibold text-[#9BAAC2] block mb-1">
                        Release Time (IST) *
                      </label>
                      <div className="flex items-center gap-1.5">
                        <select
                          aria-label="Edit Hour"
                          value={editScheduleHour}
                          onChange={(e) => setEditScheduleHour(e.target.value)}
                          className="bg-[#15233A] border border-[#1F2E47] rounded-xl px-2 py-2 text-xs text-[#F0F5FF] outline-none focus:border-[#397BFF]"
                        >
                          {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map(h => (
                            <option key={h} value={h} className="bg-[#11192A]">{h}</option>
                          ))}
                        </select>
                        <span className="text-white font-bold">:</span>
                        <select
                          aria-label="Edit Minute"
                          value={editScheduleMinute}
                          onChange={(e) => setEditScheduleMinute(e.target.value)}
                          className="bg-[#15233A] border border-[#1F2E47] rounded-xl px-2 py-2 text-xs text-[#F0F5FF] outline-none focus:border-[#397BFF]"
                        >
                          {['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'].map(m => (
                            <option key={m} value={m} className="bg-[#11192A]">{m}</option>
                          ))}
                        </select>

                        <div className="flex items-center rounded-xl bg-[#15233A] border border-[#1F2E47] p-0.5">
                          <button
                            type="button"
                            onClick={() => setEditSchedulePeriod('AM')}
                            className={`px-2 py-1 rounded-lg text-xs font-bold transition ${editSchedulePeriod === 'AM' ? 'bg-[#00A3FF] text-white shadow-sm' : 'text-[#9BAAC2] hover:text-white'
                              }`}
                          >
                            AM
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditSchedulePeriod('PM')}
                            className={`px-2 py-1 rounded-lg text-xs font-bold transition ${editSchedulePeriod === 'PM' ? 'bg-[#00A3FF] text-white shadow-sm' : 'text-[#9BAAC2] hover:text-white'
                              }`}
                          >
                            PM
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="text-[11px] text-[#9BAAC2] font-mono bg-white/5 p-2 rounded-lg">
                    Will auto-release on: <strong className="text-white">{editScheduleDate} at {editScheduleHour}:{editScheduleMinute} {editSchedulePeriod} (IST)</strong>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#1F2E47]">
              <button
                type="button"
                onClick={() => setEditingTopic(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#9BAAC2] bg-[#15233A]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!editTopicTitle.trim()) return;
                  const isReleased = editReleaseAction === 'release';
                  let scheduledIso: string | undefined = undefined;
                  if (!isReleased) {
                    let hour24 = parseInt(editScheduleHour, 10) || 10;
                    if (editSchedulePeriod === 'PM' && hour24 < 12) hour24 += 12;
                    if (editSchedulePeriod === 'AM' && hour24 === 12) hour24 = 0;
                    const hourStr = String(hour24).padStart(2, '0');
                    const minStr = String(parseInt(editScheduleMinute, 10) || 0).padStart(2, '0');
                    const scheduledMs = new Date(`${editScheduleDate}T${hourStr}:${minStr}:00+05:30`).getTime();
                    if (isNaN(scheduledMs) || scheduledMs <= Date.now()) {
                      setFeedback({ type: 'error', message: 'Scheduled release must be set to a future date and time.' });
                      return;
                    }
                    scheduledIso = new Date(scheduledMs).toISOString();
                  }

                  const resType = editingTopic.resource_type;
                  const updates: Partial<Topic> = {
                    title: editTopicTitle.trim(),
                    description: editTopicDesc.trim(),
                    is_published: isReleased,
                    release_status: isReleased ? 'released' : 'scheduled',
                    release_mode: isReleased ? 'immediate' : 'scheduled',
                    scheduled_release_at: scheduledIso,
                    released_at: isReleased ? (editingTopic.released_at || new Date().toISOString()) : undefined,
                    published_at: isReleased ? (editingTopic.published_at || new Date().toISOString()) : undefined
                  };
                  if (resType === 'video') {
                    updates.recording_link = editTopicUrl.trim();
                    updates.recording_url = editTopicUrl.trim();
                  } else if (resType === 'ppt') {
                    updates.ppt_url = editTopicUrl.trim();
                    updates.ppt_file_url = editTopicUrl.trim();
                  } else {
                    updates.drive_notes_link = editTopicUrl.trim();
                    updates.doc_url = editTopicUrl.trim();
                  }
                  await dataService.updateTopic(editingTopic.id, updates);
                  setEditingTopic(null);
                  loadData();
                  setFeedback({
                    type: 'success',
                    message: `Resource "${editTopicTitle.trim()}" updated successfully! Mode: ${isReleased ? 'RELEASE Immediately' : `SCHEDULED for ${editScheduleDate} at ${editScheduleHour}:${editScheduleMinute} ${editSchedulePeriod} (IST)`
                      }`
                  });
                  setTimeout(() => setFeedback(null), 4000);
                }}
                className="px-5 py-2 rounded-xl bg-[#00A8FF] text-white text-xs font-bold hover:bg-[#176BFF]"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Flashcard Modal */}
      {editingFlashcard && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md p-3 sm:p-6 flex items-center justify-center overflow-hidden animate-fadeIn"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingFlashcard(null);
          }}
        >
          <div className="bg-[#101A2D] rounded-3xl border border-[#1F2E47] max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl relative animate-scaleUp">
            <div className="flex items-center justify-between border-b border-[#1F2E47] pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-purple-400" />
                Edit Flashcard
              </h3>
              <button onClick={() => setEditingFlashcard(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-white block mb-1">Question / Front *</label>
                <textarea
                  rows={2}
                  value={editFcQuestion}
                  onChange={(e) => setEditFcQuestion(e.target.value)}
                  className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl p-3 text-xs text-white outline-none focus:border-purple-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-white block mb-1">Answer / Back *</label>
                <textarea
                  rows={3}
                  value={editFcAnswer}
                  onChange={(e) => setEditFcAnswer(e.target.value)}
                  className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl p-3 text-xs text-white outline-none focus:border-purple-500"
                />
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-[#9BAAC2]">Difficulty:</span>
                {(['easy', 'medium', 'hard'] as const).map(diff => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setEditFcDifficulty(diff)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold uppercase transition ${editFcDifficulty === diff
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'bg-[#0A101D] border border-white/10 text-slate-400'
                      }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>

              {/* Release Schedule Selector for Edit Flashcard */}
              <div className="p-3.5 bg-[#0A101D] rounded-2xl border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-[11px] font-bold text-white uppercase font-mono tracking-wider">
                      RELEASE &amp; PUBLISHING AUTOMATION
                    </span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/5 text-[#9BAAC2] border border-white/10">
                    Mode: {editFcReleaseAction === 'release' ? 'Immediate' : 'Scheduled'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label
                    className={`p-2.5 rounded-xl border flex items-start gap-2 cursor-pointer transition ${
                      editFcReleaseAction === 'release'
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                        : 'bg-[#15233A] border-white/10 text-[#9BAAC2]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="edit_fc_release_action"
                      checked={editFcReleaseAction === 'release'}
                      onChange={() => setEditFcReleaseAction('release')}
                      className="mt-0.5 w-3.5 h-3.5 text-emerald-500 accent-emerald-500 cursor-pointer"
                    />
                    <div>
                      <div className="text-xs font-bold text-white">RELEASE Now</div>
                      <div className="text-[10px] text-[#9BAAC2]">Live immediately</div>
                    </div>
                  </label>

                  <label
                    className={`p-2.5 rounded-xl border flex items-start gap-2 cursor-pointer transition ${
                      editFcReleaseAction === 'hold'
                        ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                        : 'bg-[#15233A] border-white/10 text-[#9BAAC2]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="edit_fc_release_action"
                      checked={editFcReleaseAction === 'hold'}
                      onChange={() => setEditFcReleaseAction('hold')}
                      className="mt-0.5 w-3.5 h-3.5 text-amber-500 accent-amber-500 cursor-pointer"
                    />
                    <div>
                      <div className="text-xs font-bold text-white">HOLD / Schedule</div>
                      <div className="text-[10px] text-[#9BAAC2]">Release on date</div>
                    </div>
                  </label>
                </div>

                {editFcReleaseAction === 'hold' && (
                  <div className="p-3 bg-[#15233A] rounded-xl border border-white/10 space-y-2 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-[#9BAAC2] block mb-1">Release Date *</label>
                        <input
                          type="date"
                          value={editFcScheduleDate}
                          onChange={(e) => setEditFcScheduleDate(e.target.value)}
                          className="w-full bg-[#0A101D] border border-[#1F2E47] rounded-xl px-2.5 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-[#9BAAC2] block mb-1">Time (IST) *</label>
                        <div className="flex items-center gap-1.5">
                          <select
                            aria-label="Edit Flashcard Release Hour"
                            value={editFcScheduleHour}
                            onChange={(e) => setEditFcScheduleHour(e.target.value)}
                            className="bg-[#0A101D] border border-[#1F2E47] rounded-xl px-2 py-1.5 text-xs text-white"
                          >
                            {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map(h => (
                              <option key={h} value={h}>{h}</option>
                            ))}
                          </select>
                          <span className="text-white font-bold">:</span>
                          <select
                            aria-label="Edit Flashcard Release Minute"
                            value={editFcScheduleMinute}
                            onChange={(e) => setEditFcScheduleMinute(e.target.value)}
                            className="bg-[#0A101D] border border-[#1F2E47] rounded-xl px-2 py-1.5 text-xs text-white"
                          >
                            {['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'].map(m => (
                              <option key={m} value={m}>{m}</option>
                            ))}
                          </select>
                          <div className="flex items-center rounded-lg bg-[#0A101D] border border-[#1F2E47] p-0.5">
                            <button
                              type="button"
                              onClick={() => setEditFcSchedulePeriod('AM')}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${editFcSchedulePeriod === 'AM' ? 'bg-[#00A3FF] text-white' : 'text-[#9BAAC2]'}`}
                            >
                              AM
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditFcSchedulePeriod('PM')}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${editFcSchedulePeriod === 'PM' ? 'bg-[#00A3FF] text-white' : 'text-[#9BAAC2]'}`}
                            >
                              PM
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="text-[10px] text-[#9BAAC2] font-mono">
                      Will auto-release: <strong className="text-white">{editFcScheduleDate} at {editFcScheduleHour}:{editFcScheduleMinute} {editFcSchedulePeriod} (IST)</strong>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#1F2E47]">
              <button
                type="button"
                onClick={() => setEditingFlashcard(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#9BAAC2] bg-[#15233A]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!editFcQuestion.trim() || !editFcAnswer.trim()) return;
                  const isReleased = editFcReleaseAction === 'release';
                  let scheduledIso: string | undefined = undefined;
                  if (!isReleased) {
                    let hour24 = parseInt(editFcScheduleHour, 10) || 10;
                    if (editFcSchedulePeriod === 'PM' && hour24 < 12) hour24 += 12;
                    if (editFcSchedulePeriod === 'AM' && hour24 === 12) hour24 = 0;
                    const hourStr = String(hour24).padStart(2, '0');
                    const minStr = String(parseInt(editFcScheduleMinute, 10) || 0).padStart(2, '0');
                    const scheduledMs = new Date(`${editFcScheduleDate}T${hourStr}:${minStr}:00+05:30`).getTime();
                    if (isNaN(scheduledMs) || scheduledMs <= Date.now()) {
                      setFeedback({ type: 'error', message: 'Scheduled release must be set to a future date and time.' });
                      return;
                    }
                    scheduledIso = new Date(scheduledMs).toISOString();
                  }

                  try {
                    await dataService.updateFlashcard(editingFlashcard.id, {
                      question: editFcQuestion.trim(),
                      answer: editFcAnswer.trim(),
                      difficulty: editFcDifficulty,
                      is_published: isReleased,
                      release_status: isReleased ? 'released' : 'scheduled',
                      scheduled_release_at: scheduledIso,
                      released_at: isReleased ? (editingFlashcard.released_at || new Date().toISOString()) : undefined
                    });
                    setEditingFlashcard(null);
                    loadData();
                    setFeedback({
                      type: 'success',
                      message: `Flashcard updated successfully! Mode: ${
                        isReleased ? 'RELEASE Immediately' : `SCHEDULED for ${editFcScheduleDate} at ${editFcScheduleHour}:${editFcScheduleMinute} ${editFcSchedulePeriod} (IST)`
                      }`
                    });
                    setTimeout(() => setFeedback(null), 3500);
                  } catch (err: any) {
                    setFeedback({ type: 'error', message: err?.message || 'Failed to update flashcard in Supabase.' });
                  }
                }}
                className="px-5 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-500"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Interview Question Modal */}
      {editingInterview && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md p-3 sm:p-6 flex items-center justify-center overflow-hidden animate-fadeIn"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingInterview(null);
          }}
        >
          <div className="bg-[#101A2D] rounded-3xl border border-[#1F2E47] max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl relative animate-scaleUp">
            <div className="flex items-center justify-between border-b border-[#1F2E47] pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-emerald-400" />
                Edit Interview Question
              </h3>
              <button onClick={() => setEditingInterview(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-white block mb-1">Question Field *</label>
                <textarea
                  rows={2}
                  value={editIqQuestion}
                  onChange={(e) => setEditIqQuestion(e.target.value)}
                  className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl p-3 text-xs text-white outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-white block mb-1">Model Answer Field *</label>
                <textarea
                  rows={3}
                  value={editIqAnswer}
                  onChange={(e) => setEditIqAnswer(e.target.value)}
                  className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl p-3 text-xs text-white outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-white block mb-1">Role / Tech Domain</label>
                <input
                  type="text"
                  value={editIqRole}
                  onChange={(e) => setEditIqRole(e.target.value)}
                  className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-emerald-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#1F2E47]">
              <button
                type="button"
                onClick={() => setEditingInterview(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#9BAAC2] bg-[#15233A]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!editIqQuestion.trim() || !editIqAnswer.trim()) return;
                  try {
                    await dataService.updateInterviewQuestion(editingInterview.id, {
                      question: editIqQuestion.trim(),
                      model_answer: editIqAnswer.trim(),
                      answer: editIqAnswer.trim(),
                      role_category: editIqRole.trim()
                    });
                    setEditingInterview(null);
                    loadData();
                    setFeedback({ type: 'success', message: 'Interview question updated permanently in Supabase!' });
                    setTimeout(() => setFeedback(null), 3000);
                  } catch (err: any) {
                    setFeedback({ type: 'error', message: err?.message || 'Failed to update interview question in Supabase.' });
                  }
                }}
                className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Add Module Modal */}
      {showQuickAddModule && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md p-3 sm:p-6 flex items-center justify-center overflow-hidden animate-fadeIn"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowQuickAddModule(false);
          }}
        >
          <div className="bg-[#101A2D] rounded-3xl border border-[#1F2E47] max-w-md w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl relative animate-scaleUp">
            <div className="flex items-center justify-between border-b border-[#1F2E47] pb-3">
              <h3 className="text-sm font-bold text-white">Create Curriculum Module</h3>
              <button onClick={() => setShowQuickAddModule(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleQuickAddModule} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-white block mb-1">Module Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Asynchronous Microservices & Event Streams"
                  value={quickModuleTitle}
                  onChange={(e) => setQuickModuleTitle(e.target.value)}
                  className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-[#397BFF]"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-white block mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Module objectives and competencies..."
                  value={quickModuleDesc}
                  onChange={(e) => setQuickModuleDesc(e.target.value)}
                  className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl p-3 text-xs text-white outline-none focus:border-[#397BFF]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowQuickAddModule(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#9BAAC2] bg-[#15233A]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#00A8FF] text-white text-xs font-bold hover:bg-[#176BFF]"
                >
                  Save Module
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResourcePublishingPage;
