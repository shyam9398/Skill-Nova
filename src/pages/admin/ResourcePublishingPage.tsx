import React, { useState, useEffect } from 'react';
import {
  UploadCloud, Video, Presentation as PresentationIcon, FileText, HelpCircle,
  Layers, CheckCircle2, AlertCircle, Clock, Trash2, Edit3,
  Calendar, Eye, Play, Sparkles, Plus, X, Check, Save,
  ChevronRight, RefreshCw, Lock, ShieldCheck, AlertTriangle, BookOpen,
  Search, Filter, ExternalLink, FileCode, ArrowUpDown, ChevronDown
} from 'lucide-react';
import { dataService } from '../../services/dataService';
import { resolveResourceUrl } from '../../utils/resourceUrlResolver';
import { SkillNovaDocumentViewer } from '../../components/resource/SkillNovaDocumentViewer';
import { storageService } from '../../services/storageService';
import type { Course, CourseModule, CourseSubModule, Topic, Flashcard, Presentation, DbLearningResource, InterviewQuestion } from '../../types';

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

  // 2. PPT Presentation URL (Slide restrictions completely removed)
  const [pptUrl, setPptUrl] = useState('');

  // 3. Notes & Documents URL (Page restrictions completely removed)
  const [notesDocUrl, setNotesDocUrl] = useState('');

  // 4. Interview Questions URL
  const [interviewDocUrl, setInterviewDocUrl] = useState('');

  // Resource Management List Filter & Preview State
  const [listCategoryFilter, setListCategoryFilter] = useState<'all' | 'ppt' | 'notes' | 'interview' | 'flashcards' | 'video'>('all');
  const [listStatusFilter, setListStatusFilter] = useState<'all' | 'published' | 'scheduled' | 'pending' | 'draft'>('all');
  const [listSearchQuery, setListSearchQuery] = useState('');
  const [previewModalResource, setPreviewModalResource] = useState<{
    type: 'video' | 'ppt' | 'notes' | 'interview' | 'flashcards';
    title: string;
    url?: string;
    description?: string;
    role?: string;
    question?: string;
    answer?: string;
    difficulty?: string;
    totalSlides?: number;
    slideStart?: number;
    slideEnd?: number;
  } | null>(null);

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
  const [editIqReleaseAction, setEditIqReleaseAction] = useState<'release' | 'hold'>('release');
  const [editIqScheduleDate, setEditIqScheduleDate] = useState('');
  const [editIqScheduleHour, setEditIqScheduleHour] = useState('10');
  const [editIqScheduleMinute, setEditIqScheduleMinute] = useState('00');
  const [editIqSchedulePeriod, setEditIqSchedulePeriod] = useState<'AM' | 'PM'>('AM');
  const [previewFlipped, setPreviewFlipped] = useState(false);

  // Release / Hold Scheduling management in Asia/Kolkata (IST)
  const [releaseAction, setReleaseAction] = useState<'release' | 'scheduled' | 'hold' | 'draft'>('release');
  const [scheduleDate, setScheduleDate] = useState(new Date().toISOString().split('T')[0]);
  const [scheduleHour, setScheduleHour] = useState('10');
  const [scheduleMinute, setScheduleMinute] = useState('00');
  const [schedulePeriod, setSchedulePeriod] = useState<'AM' | 'PM'>('AM');
  const [selectedTimezone] = useState('Asia/Kolkata');

  // Edit Topic Publishing Automation State
  const [editReleaseAction, setEditReleaseAction] = useState<'release' | 'scheduled' | 'hold' | 'draft'>('release');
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

  // Dedicated persistent arrays from Supabase tables
  const [existingPresentations, setExistingPresentations] = useState<Presentation[]>([]);
  const [existingLearningResources, setExistingLearningResources] = useState<DbLearningResource[]>([]);

  // PPT File & Slides State
  const [pptFile, setPptFile] = useState<File | null>(null);
  const [pptTotalSlides, setPptTotalSlides] = useState('10');
  const [isUploadingPpt, setIsUploadingPpt] = useState(false);

  // Notes File & Type State
  const [notesFile, setNotesFile] = useState<File | null>(null);
  const [notesResourceType, setNotesResourceType] = useState<'notes' | 'pdf' | 'document'>('notes');
  const [isUploadingNotes, setIsUploadingNotes] = useState(false);

  // Quick Topic Creation for Notes when module has 0 topics
  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [isCreatingTopic, setIsCreatingTopic] = useState(false);

  // Edit Presentation State
  const [editingPresentation, setEditingPresentation] = useState<Presentation | null>(null);
  const [editPresTitle, setEditPresTitle] = useState('');
  const [editPresDesc, setEditPresDesc] = useState('');
  const [editPresUrl, setEditPresUrl] = useState('');
  const [editPresTotalSlides, setEditPresTotalSlides] = useState(10);
  const [editPresReleaseAction, setEditPresReleaseAction] = useState<'release' | 'scheduled' | 'hold' | 'draft'>('release');
  const [editPresScheduleDate, setEditPresScheduleDate] = useState('');
  const [editPresScheduleHour, setEditPresScheduleHour] = useState('10');
  const [editPresScheduleMinute, setEditPresScheduleMinute] = useState('00');
  const [editPresSchedulePeriod, setEditPresSchedulePeriod] = useState<'AM' | 'PM'>('AM');

  // Edit Learning Resource State
  const [editingLearningResource, setEditingLearningResource] = useState<DbLearningResource | null>(null);
  const [editLrTitle, setEditLrTitle] = useState('');
  const [editLrUrl, setEditLrUrl] = useState('');
  const [editLrResourceType, setEditLrResourceType] = useState<'notes' | 'pdf' | 'document'>('notes');
  const [editLrReleaseAction, setEditLrReleaseAction] = useState<'release' | 'scheduled' | 'hold' | 'draft'>('release');
  const [editLrScheduleDate, setEditLrScheduleDate] = useState('');
  const [editLrScheduleHour, setEditLrScheduleHour] = useState('10');
  const [editLrScheduleMinute, setEditLrScheduleMinute] = useState('00');
  const [editLrSchedulePeriod, setEditLrSchedulePeriod] = useState<'AM' | 'PM'>('AM');

  // Delete Confirmation Modal State
  const [deletingItem, setDeletingItem] = useState<{
    id: string;
    title: string;
    type: string;
    sourceType?: 'presentation' | 'learning_resource' | 'topic' | 'flashcard' | 'interview';
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    void dataService.syncCoursesFromSupabase();
    void dataService.syncModulesFromSupabase();
    void dataService.syncSubModulesFromSupabase();
    void dataService.syncTopicsFromSupabase();
    void dataService.syncPresentationsFromSupabase();
    void dataService.syncLearningResourcesFromSupabase();
    void dataService.syncFlashcardsFromSupabase();
    void dataService.syncInterviewQuestionsFromSupabase();
    loadData();
    const unsubscribe = dataService.subscribe(loadData);
    return () => unsubscribe();
  }, []);

  // Modal background scroll lock & escape listener (Requirement 1)
  useEffect(() => {
    const isAnyModalOpen = Boolean(
      editingTopic ||
      editingFlashcard ||
      editingInterview ||
      editingPresentation ||
      editingLearningResource ||
      deletingItem ||
      showQuickAddModule ||
      previewModalResource
    );
    if (isAnyModalOpen) {
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setEditingTopic(null);
          setEditingFlashcard(null);
          setEditingInterview(null);
          setEditingPresentation(null);
          setEditingLearningResource(null);
          setDeletingItem(null);
          setShowQuickAddModule(false);
          setPreviewModalResource(null);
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
  }, [editingTopic, editingFlashcard, editingInterview, editingPresentation, editingLearningResource, deletingItem, showQuickAddModule, previewModalResource]);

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

    const allPresentations = dataService.getAllAdminPresentations();
    setExistingPresentations(
      activeCourseId ? allPresentations.filter(p => !p.course_id || p.course_id === activeCourseId) : allPresentations
    );

    const allLearningResources = dataService.getAllAdminLearningResources();
    setExistingLearningResources(
      activeCourseId ? allLearningResources.filter(r => !r.course_id || r.course_id === activeCourseId) : allLearningResources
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

  const formatISTDateTime = (isoString?: string) => {
    if (!isoString) return { date: '—', time: '—', full: '—' };
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return { date: '—', time: '—', full: '—' };
      const dateStr = d.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric' });
      const timeStr = d.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true });
      return { date: dateStr, time: timeStr, full: `${dateStr}, ${timeStr}` };
    } catch {
      return { date: '—', time: '—', full: '—' };
    }
  };

  const allUnifiedResources = React.useMemo(() => {
    const items: Array<{
      id: string;
      courseId?: string;
      moduleId?: string;
      title: string;
      category: 'ppt' | 'notes' | 'interview' | 'flashcards' | 'video';
      description: string;
      urlOrPreview: string;
      releaseStatus: 'published' | 'scheduled' | 'pending' | 'draft';
      scheduledAt?: string;
      createdAt?: string;
      updatedAt?: string;
      sourceType: 'presentation' | 'learning_resource' | 'topic' | 'flashcard' | 'interview';
      raw: any;
    }> = [];

    // 1. Learning Resources (public.learning_resources table - Primary Source of Truth for Notes, PPT, Flashcards, Interview)
    existingLearningResources.forEach(lr => {
      const cat = dataService.classifyLearningResource(lr);
      let status: 'published' | 'scheduled' | 'pending' | 'draft' = 'published';
      const relSt = (lr.release_status || '').toLowerCase();
      if (relSt === 'draft') {
        status = 'draft';
      } else if (relSt === 'scheduled' || (lr.scheduled_release_at && new Date(lr.scheduled_release_at).getTime() > Date.now() && relSt !== 'released')) {
        status = 'scheduled';
      } else if (relSt === 'held' || relSt === 'hold' || relSt === 'on_hold' || relSt === 'pending') {
        status = 'pending';
      } else {
        status = 'published';
      }

      let displayTitle = lr.title || 'Untitled Resource';
      let desc = `Resource type: ${lr.resource_type.toUpperCase()}${lr.file_size_bytes ? ` • ${(lr.file_size_bytes / 1024).toFixed(1)} KB` : ''}`;
      let preview = lr.url || '';

      if (cat === 'flashcards') {
        const cards = dataService.parseFlashcardsFromResource(lr);
        desc = `${cards.length} Flashcard${cards.length === 1 ? '' : 's'}`;
        if (cards.length > 0) preview = cards[0].question;
      } else if (cat === 'interview') {
        const questions = dataService.parseInterviewQuestionsFromResource(lr);
        if (questions.length > 0) {
          desc = `${questions.length} Interview Question${questions.length === 1 ? '' : 's'}`;
          preview = questions[0].question;
        }
      } else if (cat === 'ppt') {
        desc = `PPT Presentation Slides`;
      }

      items.push({
        id: lr.id,
        courseId: lr.course_id,
        moduleId: lr.module_id,
        title: displayTitle,
        category: cat,
        description: desc,
        urlOrPreview: preview,
        releaseStatus: status,
        scheduledAt: lr.scheduled_release_at,
        createdAt: lr.created_at || lr.published_at,
        updatedAt: lr.updated_at || lr.created_at || lr.published_at,
        sourceType: 'learning_resource',
        raw: lr
      });
    });

    const lrIds = new Set(existingLearningResources.map(lr => lr.id));
    const lrUrls = new Set(existingLearningResources.map(lr => (lr.url || '').toLowerCase()).filter(Boolean));

    // 2. PPT Presentations (public.presentations table - deduplicated against learning_resources)
    existingPresentations.forEach(p => {
      if (lrIds.has(p.id) || (p.ppt_url && lrUrls.has(p.ppt_url.toLowerCase()))) return;

      let status: 'published' | 'scheduled' | 'pending' | 'draft' = 'published';
      if (p.release_status === 'scheduled' || (p.scheduled_release_at && new Date(p.scheduled_release_at).getTime() > Date.now() && !p.is_published)) {
        status = 'scheduled';
      } else if (p.release_status === 'held' || p.release_status === 'hold' || p.release_status === 'on_hold' || p.release_status === 'pending') {
        status = 'pending';
      } else if (p.release_status === 'draft') {
        status = 'draft';
      } else if (p.release_status === 'released' || p.release_status === 'published' || p.is_published) {
        status = 'published';
      }

      items.push({
        id: p.id,
        courseId: p.course_id,
        moduleId: p.module_id,
        title: p.title || 'Untitled Presentation',
        category: 'ppt',
        description: p.description || `${p.total_slides || 1} slides presentation`,
        urlOrPreview: p.ppt_url || '',
        releaseStatus: status,
        scheduledAt: p.scheduled_release_at,
        createdAt: p.created_at,
        updatedAt: p.updated_at || p.created_at,
        sourceType: 'presentation',
        raw: p
      });
    });

    // 3. Topics (Video and other legacy topic-based resources, avoiding duplicate PPTs/Notes)
    existingResources.forEach(t => {
      if (lrIds.has(t.id) || (t.ppt_url && lrUrls.has(t.ppt_url.toLowerCase())) || (t.drive_notes_link && lrUrls.has(t.drive_notes_link.toLowerCase()))) return;
      if (t.resource_type === 'ppt' && existingPresentations.some(p => p.id === t.id || (p.ppt_url && t.ppt_url && p.ppt_url === t.ppt_url))) return;

      let cat: 'ppt' | 'notes' | 'interview' | 'video' = 'notes';
      if (t.resource_type === 'video' || t.recording_link) cat = 'video';
      else if (t.resource_type === 'ppt' || t.ppt_url) cat = 'ppt';
      else if (t.resource_type === 'interview') cat = 'interview';
      else cat = 'notes';

      let status: 'published' | 'scheduled' | 'pending' | 'draft' = 'published';
      if (t.release_status === 'scheduled' || (t.scheduled_release_at && new Date(t.scheduled_release_at).getTime() > Date.now() && t.release_status !== 'released' && t.release_status !== 'published')) {
        status = 'scheduled';
      } else if (t.release_status === 'held' || t.release_status === 'hold' || t.release_status === 'pending') {
        status = 'pending';
      } else if (t.release_status === 'draft') {
        status = 'draft';
      } else if (t.release_status === 'released' || t.release_status === 'published' || t.release_status === 'active' || t.is_published) {
        status = 'published';
      }

      const preview = t.recording_link || t.ppt_url || t.drive_notes_link || t.doc_url || '';
      items.push({
        id: t.id,
        courseId: t.course_id,
        moduleId: t.module_id,
        title: t.title || 'Untitled Resource',
        category: cat,
        description: t.description || 'No description provided.',
        urlOrPreview: preview,
        releaseStatus: status,
        scheduledAt: t.scheduled_release_at,
        createdAt: t.created_at,
        updatedAt: t.updated_at || t.created_at,
        sourceType: 'topic',
        raw: t
      });
    });

    // 4. Flashcards (legacy table deduplicated against learning_resources)
    existingFlashcards.forEach(fc => {
      if (lrIds.has(fc.id)) return;

      let status: 'published' | 'scheduled' | 'pending' | 'draft' = 'published';
      const relSt = (fc.release_status || '').toLowerCase();
      if (relSt === 'scheduled' || (fc.scheduled_release_at && new Date(fc.scheduled_release_at).getTime() > Date.now() && !fc.is_published)) {
        status = 'scheduled';
      } else if (relSt === 'draft') {
        status = 'draft';
      } else if (relSt === 'held' || relSt === 'hold' || relSt === 'on_hold' || relSt === 'pending') {
        status = 'pending';
      } else {
        status = 'published';
      }

      items.push({
        id: fc.id,
        courseId: fc.course_id,
        moduleId: fc.module_id,
        title: fc.title || (fc.question ? `Q: ${fc.question.slice(0, 50)}...` : 'Flashcard'),
        category: 'flashcards',
        description: fc.question || '',
        urlOrPreview: fc.answer || '',
        releaseStatus: status,
        scheduledAt: fc.scheduled_release_at,
        createdAt: fc.created_at,
        updatedAt: fc.updated_at || fc.created_at,
        sourceType: 'flashcard',
        raw: fc
      });
    });

    // 5. Interview Questions (legacy table deduplicated against learning_resources)
    existingInterviews.forEach(iq => {
      if (lrIds.has(iq.id)) return;

      let status: 'published' | 'scheduled' | 'pending' | 'draft' = 'published';
      const relSt = (iq.release_status || '').toLowerCase();
      if (relSt === 'scheduled' || (iq.scheduled_release_at && new Date(iq.scheduled_release_at).getTime() > Date.now() && !iq.is_published)) {
        status = 'scheduled';
      } else if (relSt === 'draft') {
        status = 'draft';
      } else if (relSt === 'held' || relSt === 'hold' || relSt === 'on_hold' || relSt === 'pending') {
        status = 'pending';
      } else {
        status = 'published';
      }

      items.push({
        id: iq.id,
        courseId: iq.course_id,
        moduleId: iq.module_id,
        title: iq.title || (iq.question ? `Q: ${iq.question.slice(0, 50)}...` : 'Interview Question'),
        category: 'interview',
        description: iq.question || '',
        urlOrPreview: iq.model_answer || iq.answer || iq.doc_url || '',
        releaseStatus: status,
        scheduledAt: iq.scheduled_release_at,
        createdAt: iq.created_at,
        updatedAt: iq.updated_at || iq.created_at,
        sourceType: 'interview',
        raw: iq
      });
    });

    return items.sort((a, b) => {
      const timeA = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const timeB = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return timeB - timeA;
    });
  }, [existingPresentations, existingLearningResources, existingResources, existingFlashcards, existingInterviews]);

  const filteredUnifiedResources = React.useMemo(() => {
    return allUnifiedResources.filter(item => {
      if (listCategoryFilter !== 'all' && item.category !== listCategoryFilter) return false;
      if (listStatusFilter !== 'all' && item.releaseStatus !== listStatusFilter) return false;
      if (listSearchQuery.trim()) {
        const q = listSearchQuery.toLowerCase();
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchDesc = item.description.toLowerCase().includes(q);
        const matchCat = item.category.toLowerCase().includes(q);
        const matchUrl = item.urlOrPreview.toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchCat && !matchUrl) return false;
      }
      return true;
    });
  }, [allUnifiedResources, listCategoryFilter, listStatusFilter, listSearchQuery]);

  const openEditModalForResource = (item: typeof allUnifiedResources[0]) => {
    if (item.sourceType === 'presentation') {
      const p = item.raw as Presentation;
      setEditingPresentation(p);
      setEditPresTitle(p.title || '');
      setEditPresDesc(p.description || '');
      setEditPresUrl(p.ppt_url || '');
      setEditPresTotalSlides(p.total_slides || 10);
      const isScheduled = p.release_status === 'scheduled';
      const isHeld = p.release_status === 'held' || p.release_status === 'hold' || p.release_status === 'on_hold';
      const isDraft = p.release_status === 'draft';
      const live = p.release_status === 'released' || p.release_status === 'published' || (p.is_published && !isHeld && !isScheduled && !isDraft);
      setEditPresReleaseAction(live ? 'release' : isScheduled ? 'scheduled' : isDraft ? 'draft' : 'hold');
      if (p.scheduled_release_at) {
        try {
          const istStr = new Date(p.scheduled_release_at).toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });
          const istD = new Date(istStr);
          const yyyy = istD.getFullYear();
          const mm = String(istD.getMonth() + 1).padStart(2, '0');
          const dd = String(istD.getDate()).padStart(2, '0');
          setEditPresScheduleDate(`${yyyy}-${mm}-${dd}`);
          let h = istD.getHours();
          const period = h >= 12 ? 'PM' : 'AM';
          h = h % 12 || 12;
          setEditPresScheduleHour(String(h).padStart(2, '0'));
          setEditPresScheduleMinute(String(Math.floor(istD.getMinutes() / 5) * 5).padStart(2, '0'));
          setEditPresSchedulePeriod(period);
        } catch {
          setEditPresScheduleDate(new Date().toISOString().split('T')[0]);
        }
      } else {
        setEditPresScheduleDate(new Date().toISOString().split('T')[0]);
      }
    } else if (item.sourceType === 'learning_resource') {
      const lr = item.raw as DbLearningResource;
      setEditingLearningResource(lr);
      setEditLrTitle(lr.title || '');
      setEditLrUrl(lr.url || '');
      setEditLrResourceType((lr.resource_type as any) || 'notes');
      const st = (lr.release_status || '').toLowerCase();
      if (st === 'draft') {
        setEditLrReleaseAction('draft');
      } else if (st === 'scheduled') {
        setEditLrReleaseAction('scheduled');
      } else if (st === 'held' || st === 'hold' || st === 'on_hold') {
        setEditLrReleaseAction('hold');
      } else {
        setEditLrReleaseAction('release');
      }
      if (lr.scheduled_release_at) {
        try {
          const istStr = new Date(lr.scheduled_release_at).toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });
          const istD = new Date(istStr);
          const yyyy = istD.getFullYear();
          const mm = String(istD.getMonth() + 1).padStart(2, '0');
          const dd = String(istD.getDate()).padStart(2, '0');
          setEditLrScheduleDate(`${yyyy}-${mm}-${dd}`);
          let h = istD.getHours();
          const period = h >= 12 ? 'PM' : 'AM';
          h = h % 12 || 12;
          setEditLrScheduleHour(String(h).padStart(2, '0'));
          setEditLrScheduleMinute(String(Math.floor(istD.getMinutes() / 5) * 5).padStart(2, '0'));
          setEditLrSchedulePeriod(period);
        } catch {
          setEditLrScheduleDate(new Date().toISOString().split('T')[0]);
        }
      } else {
        setEditLrScheduleDate(new Date().toISOString().split('T')[0]);
      }
    } else if (item.sourceType === 'topic') {
      const topic = item.raw as Topic;
      setEditingTopic(topic);
      setEditTopicTitle(topic.title || '');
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
          setEditScheduleDate(new Date().toISOString().split('T')[0]);
          setEditScheduleHour('10');
          setEditScheduleMinute('00');
          setEditSchedulePeriod('AM');
        }
      } else {
        setEditScheduleDate(new Date().toISOString().split('T')[0]);
        setEditScheduleHour('10');
        setEditScheduleMinute('00');
        setEditSchedulePeriod('AM');
      }
    } else if (item.sourceType === 'flashcard') {
      const fc = item.raw as Flashcard;
      setEditingFlashcard(fc);
      setEditFcQuestion(fc.question || '');
      setEditFcAnswer(fc.answer || '');
      setEditFcDifficulty(fc.difficulty || 'medium');
      const isScheduled = fc.release_status === 'scheduled';
      const isHeld = fc.release_status === 'held' || fc.release_status === 'hold';
      const live = fc.release_status === 'released' || fc.release_status === 'published' || (fc.is_published && !isHeld && !isScheduled);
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
    } else if (item.sourceType === 'interview') {
      const iq = item.raw;
      setEditingInterview(iq);
      setEditIqQuestion(iq.question || '');
      setEditIqAnswer(iq.model_answer || iq.answer || '');
      setEditIqRole(iq.role_category || 'Full Stack Engineer');
      const isScheduled = iq.release_status === 'scheduled';
      const isHeld = iq.release_status === 'held' || iq.release_status === 'hold';
      const live = iq.release_status === 'released' || iq.release_status === 'published' || (iq.is_published !== false && !isHeld && !isScheduled);
      setEditIqReleaseAction(live ? 'release' : 'hold');
      if (iq.scheduled_release_at) {
        try {
          const istStr = new Date(iq.scheduled_release_at).toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });
          const istD = new Date(istStr);
          const yyyy = istD.getFullYear();
          const mm = String(istD.getMonth() + 1).padStart(2, '0');
          const dd = String(istD.getDate()).padStart(2, '0');
          setEditIqScheduleDate(`${yyyy}-${mm}-${dd}`);
          let h = istD.getHours();
          const p = h >= 12 ? 'PM' : 'AM';
          h = h % 12 || 12;
          setEditIqScheduleHour(String(h).padStart(2, '0'));
          setEditIqScheduleMinute(String(Math.floor(istD.getMinutes() / 5) * 5).padStart(2, '0'));
          setEditIqSchedulePeriod(p);
        } catch {
          setEditIqScheduleDate(new Date().toISOString().split('T')[0]);
        }
      } else {
        setEditIqScheduleDate(new Date().toISOString().split('T')[0]);
      }
    }
  };

  const handleDeleteResource = (item: typeof allUnifiedResources[0]) => {
    setDeletingItem({
      id: item.id,
      title: item.title,
      type: item.category,
      sourceType: item.sourceType
    });
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    setIsDeleting(true);
    try {
      if (deletingItem.sourceType === 'presentation') {
        await dataService.deletePresentation(deletingItem.id);
      } else if (deletingItem.sourceType === 'learning_resource') {
        await dataService.deleteLearningResource(deletingItem.id);
      } else if (deletingItem.sourceType === 'topic') {
        await dataService.deleteTopic(deletingItem.id);
      } else if (deletingItem.sourceType === 'flashcard') {
        await dataService.deleteFlashcard(deletingItem.id);
      } else if (deletingItem.sourceType === 'interview') {
        await dataService.deleteInterviewQuestion(deletingItem.id);
      }
      setDeletingItem(null);
      loadData();
      setFeedback({ type: 'success', message: `Resource "${deletingItem.title}" permanently deleted from Supabase.` });
      setTimeout(() => setFeedback(null), 3000);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Failed to delete resource.' });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleResourceStatus = async (item: typeof allUnifiedResources[0]) => {
    const isLive = item.releaseStatus === 'published';
    const newStatus = isLive ? 'on_hold' : 'released';
    const nowIso = new Date().toISOString();
    try {
      if (item.sourceType === 'presentation') {
        await dataService.updatePresentation(item.id, {
          release_status: newStatus,
          is_published: newStatus === 'released',
          released_at: newStatus === 'released' ? nowIso : undefined,
          published_at: newStatus === 'released' ? nowIso : undefined,
        });
      } else if (item.sourceType === 'learning_resource') {
        await dataService.updateLearningResource(item.id, {
          release_status: newStatus,
          released_at: newStatus === 'released' ? nowIso : undefined,
          published_at: newStatus === 'released' ? nowIso : undefined,
        });
      } else if (item.sourceType === 'topic') {
        await dataService.updateTopic(item.id, {
          release_status: newStatus,
          is_published: newStatus === 'released',
          released_at: newStatus === 'released' ? nowIso : undefined
        });
      } else if (item.sourceType === 'flashcard') {
        await dataService.updateFlashcard(item.id, {
          release_status: newStatus,
          is_published: newStatus === 'released',
          released_at: newStatus === 'released' ? nowIso : undefined
        });
      } else if (item.sourceType === 'interview') {
        await dataService.updateInterviewQuestion(item.id, {
          release_status: newStatus,
          is_published: newStatus === 'released',
          released_at: newStatus === 'released' ? nowIso : undefined
        });
      }
      loadData();
      setFeedback({
        type: 'success',
        message: `Resource "${item.title}" ${newStatus === 'released' ? 'released immediately to students' : 'put on hold'}.`
      });
      setTimeout(() => setFeedback(null), 3000);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Failed to update resource status.' });
    }
  };

  const handlePreviewResource = (item: typeof allUnifiedResources[0]) => {
    setPreviewFlipped(false);
    if (item.sourceType === 'presentation') {
      const raw = item.raw as Presentation;
      setPreviewModalResource({
        type: 'ppt',
        title: item.title,
        url: item.urlOrPreview,
        description: item.description,
        totalSlides: raw.total_slides
      });
    } else if (item.sourceType === 'learning_resource') {
      setPreviewModalResource({
        type: 'notes',
        title: item.title,
        url: item.urlOrPreview,
        description: item.description
      });
    } else if (item.sourceType === 'topic') {
      const raw = item.raw as Topic;
      setPreviewModalResource({
        type: item.category,
        title: item.title,
        url: item.urlOrPreview,
        description: item.description,
        totalSlides: raw.total_slides,
        slideStart: raw.slide_start,
        slideEnd: raw.slide_end
      });
    } else if (item.sourceType === 'flashcard') {
      const raw = item.raw as Flashcard;
      setPreviewModalResource({
        type: 'flashcards',
        title: item.title,
        question: raw.question,
        answer: raw.answer,
        difficulty: raw.difficulty,
        description: raw.question
      });
    } else if (item.sourceType === 'interview') {
      const raw = item.raw;
      setPreviewModalResource({
        type: 'interview',
        title: item.title,
        question: raw.question,
        answer: raw.model_answer || raw.answer,
        role: raw.role_category,
        url: raw.doc_url,
        description: raw.question
      });
    }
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

  // Save Resource Handler
  const handleSaveResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourseId || !selectedModuleId) {
      setFeedback({ type: 'error', message: 'Please select a Course and Curriculum Module.' });
      return;
    }

    const isReleased = releaseAction === 'release';
    const isScheduled = releaseAction === 'scheduled';
    const isHeld = releaseAction === 'hold';
    const isDraft = releaseAction === 'draft';

    let statusToSave: 'released' | 'scheduled' | 'on_hold' | 'draft' = 'released';
    if (isScheduled) statusToSave = 'scheduled';
    else if (isHeld) statusToSave = 'on_hold';
    else if (isDraft) statusToSave = 'draft';
    else statusToSave = 'released';

    let scheduledIso: string | undefined = undefined;
    if (isScheduled) {
      let hour24 = parseInt(scheduleHour, 10) || 10;
      if (schedulePeriod === 'PM' && hour24 < 12) hour24 += 12;
      if (schedulePeriod === 'AM' && hour24 === 12) hour24 = 0;
      const hourStr = String(hour24).padStart(2, '0');
      const minStr = String(parseInt(scheduleMinute, 10) || 0).padStart(2, '0');
      const scheduledMs = new Date(`${scheduleDate}T${hourStr}:${minStr}:00+05:30`).getTime();
      if (isNaN(scheduledMs) || scheduledMs <= Date.now()) {
        setFeedback({ type: 'error', message: 'Scheduled release must be set to a future date and time in IST.' });
        return;
      }
      scheduledIso = new Date(scheduledMs).toISOString();
    }

    // Resolve or automatically create valid topics.id UUID to satisfy foreign key constraint
    let resolvedTopicId: string | undefined = undefined;
    if (selectedTopicId && dataService.isValidUuid(selectedTopicId)) {
      resolvedTopicId = selectedTopicId;
    } else if (moduleTopics.length > 0 && dataService.isValidUuid(moduleTopics[0].id)) {
      resolvedTopicId = moduleTopics[0].id;
    } else {
      try {
        const defaultTopic = await dataService.addTopic({
          course_id: selectedCourseId,
          module_id: selectedModuleId,
          title: topicTitle.trim() || `${selectedModule?.title || 'Curriculum'} Resources`,
          resource_type: selectedType,
          is_published: isReleased,
          release_status: statusToSave === 'released' ? 'published' : statusToSave,
        });
        resolvedTopicId = defaultTopic.id;
      } catch {
        // Fallback
      }
    }

    if (!resolvedTopicId || !dataService.isValidUuid(resolvedTopicId)) {
      setFeedback({ type: 'error', message: 'A valid Topic is required. Please create or select a topic for this module.' });
      return;
    }

    // Special case for flashcard creation (Multi-Card Deck stored in learning_resources)
    if (selectedType === 'flashcards') {
      if (isSubmitting) return;
      const validCards = flashcardItems.filter(f => f.question.trim() && f.answer.trim());
      if (validCards.length === 0) {
        setFeedback({ type: 'error', message: 'At least one Flashcard with Question and Answer is required.' });
        return;
      }

      setIsSubmitting(true);
      try {
        const cardTitle = topicTitle.trim()
          ? (topicTitle.trim().startsWith('[Flashcards]') ? topicTitle.trim() : `[Flashcards] ${topicTitle.trim()}`)
          : `[Flashcards] Deck (${validCards.length} Cards)`;

        const payload = {
          type: 'flashcards',
          version: 1,
          title: cardTitle,
          cards: validCards.map((c, idx) => ({
            id: c.id || String(idx + 1),
            question: c.question.trim(),
            answer: c.answer.trim(),
            difficulty: c.difficulty || 'medium',
          })),
        };
        const dataUri = `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(payload))}`;

        // Primary permanent persistence: public.learning_resources table
        await dataService.addLearningResource({
          topic_id: resolvedTopicId,
          course_id: selectedCourseId,
          module_id: selectedModuleId,
          title: cardTitle,
          resource_type: 'document',
          url: dataUri,
          is_external: false,
          release_status: statusToSave,
          scheduled_release_at: scheduledIso,
        });

        // Also add each card to flashcards table for multi-table synchronization
        for (const card of validCards) {
          await dataService.addFlashcard({
            course_id: selectedCourseId,
            module_id: selectedModuleId,
            topic_id: resolvedTopicId,
            question: card.question.trim(),
            answer: card.answer.trim(),
            difficulty: card.difficulty,
            is_published: isReleased,
            release_status: statusToSave,
            scheduled_release_at: scheduledIso,
          });
        }

        await dataService.syncLearningResourcesFromSupabase();
        await dataService.syncFlashcardsFromSupabase(true);
        setFlashcardItems([{ id: '1', question: '', answer: '', difficulty: 'medium' }]);
        setTopicTitle('');
        loadData();
        setFeedback({
          type: 'success',
          message: `${validCards.length} Flashcard(s) saved permanently to Supabase in learning_resources! Status: ${
            isReleased ? 'RELEASED Immediately' : isScheduled ? `SCHEDULED for ${scheduleDate} at ${scheduleHour}:${scheduleMinute} ${schedulePeriod} (IST)` : isHeld ? 'ON HOLD' : 'DRAFT'
          }`,
        });
        setTimeout(() => setFeedback(null), 4000);
      } catch (err: any) {
        setFeedback({ type: 'error', message: err?.message || 'Failed to save flashcards to Supabase.' });
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Special case for Structured Interview Q&A
    if (selectedType === 'interview' && interviewMode === 'qa') {
      if (isSubmitting) return;
      const validQAs = interviewQAList.filter(q => q.question.trim() && q.answer.trim());
      if (validQAs.length === 0) {
        setFeedback({ type: 'error', message: 'At least one Interview Question with Question and Answer is required.' });
        return;
      }

      setIsSubmitting(true);
      try {
        const iqTitle = topicTitle.trim()
          ? (topicTitle.trim().startsWith('[Interview Q&A]') ? topicTitle.trim() : `[Interview Q&A] ${topicTitle.trim()}`)
          : `[Interview Q&A] Drill (${validQAs.length} Questions)`;

        const payload = {
          type: 'interview_qa',
          version: 1,
          title: iqTitle,
          questions: validQAs.map((q, idx) => ({
            id: q.id || String(idx + 1),
            question: q.question.trim(),
            answer: q.answer.trim(),
            roleCategory: q.roleCategory || 'Full Stack Engineer',
          })),
        };
        const dataUri = `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(payload))}`;

        // Primary permanent persistence: public.learning_resources table
        await dataService.addLearningResource({
          topic_id: resolvedTopicId,
          course_id: selectedCourseId,
          module_id: selectedModuleId,
          title: iqTitle,
          resource_type: 'document',
          url: dataUri,
          is_external: false,
          release_status: statusToSave,
          scheduled_release_at: scheduledIso,
        });

        // Also add each question to interview_questions table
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
              release_status: statusToSave,
              scheduled_release_at: scheduledIso,
            }
          );
        }

        await dataService.syncLearningResourcesFromSupabase();
        await dataService.syncInterviewQuestionsFromSupabase(true);
        setInterviewQAList([{ id: '1', question: '', answer: '', roleCategory: 'Full Stack Engineer' }]);
        setTopicTitle('');
        loadData();
        setFeedback({
          type: 'success',
          message: `${validQAs.length} Interview Question(s) saved permanently to Supabase in learning_resources! Status: ${
            isReleased ? 'RELEASED Immediately' : isScheduled ? `SCHEDULED for ${scheduleDate} at ${scheduleHour}:${scheduleMinute} ${schedulePeriod} (IST)` : isHeld ? 'ON HOLD' : 'DRAFT'
          }`,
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
      release_status: statusToSave === 'released' ? 'published' : statusToSave,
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
        const createdTopic = await dataService.addTopic(payload);
        setVideoUrl('');
        setTopicTitle('');
        setTopicDesc('');
        loadData();
        setFeedback({
          type: 'success',
          message: `Video Lecture "${createdTopic.title}" saved successfully to Supabase! Status: ${
            isReleased ? 'RELEASED Immediately' : isScheduled ? `SCHEDULED for ${scheduleDate} at ${scheduleHour}:${scheduleMinute} ${schedulePeriod} (IST)` : isHeld ? 'ON HOLD' : 'DRAFT'
          }`
        });
        setTimeout(() => setFeedback(null), 5000);
      } else if (selectedType === 'ppt') {
        let finalPptUrl = pptUrl.trim();
        let originalPath: string | null = null;

        if (pptFile) {
          setIsUploadingPpt(true);
          const uploadRes = await storageService.uploadLearningResource(pptFile, 'presentations');
          setIsUploadingPpt(false);
          if (!uploadRes.success || !uploadRes.url) {
            setFeedback({ type: 'error', message: uploadRes.error || 'Failed to upload PPT file to Supabase Storage.' });
            setIsSubmitting(false);
            return;
          }
          finalPptUrl = uploadRes.url;
          originalPath = uploadRes.path || null;
        }

        if (!finalPptUrl) {
          setFeedback({ type: 'error', message: 'Please upload a presentation file or provide a valid PPT URL.' });
          setIsSubmitting(false);
          return;
        }

        // Primary persistence: public.learning_resources table with resource_type = 'presentation'
        await dataService.addLearningResource({
          topic_id: resolvedTopicId,
          course_id: selectedCourseId,
          module_id: selectedModuleId,
          title: topicTitle.trim(),
          resource_type: 'presentation',
          url: finalPptUrl,
          is_external: !pptFile,
          release_status: statusToSave,
          scheduled_release_at: scheduledIso,
        });

        // Also add to public.presentations table
        const pres = await dataService.addPresentation({
          course_id: selectedCourseId,
          module_id: selectedModuleId,
          sub_module_id: selectedSubModuleId || undefined,
          title: topicTitle.trim(),
          description: topicDesc.trim(),
          ppt_url: finalPptUrl,
          original_file_path: originalPath || undefined,
          total_slides: parseInt(pptTotalSlides, 10) || 1,
          release_status: statusToSave,
          is_published: isReleased,
          scheduled_release_at: scheduledIso,
        });

        if (selectedSubModuleId) {
          await dataService.addSlideAllocation({
            presentation_id: pres.id,
            sub_module_id: selectedSubModuleId,
            release_status: isHeld ? 'locked' : isReleased ? 'released' : 'scheduled',
            scheduled_release_at: scheduledIso,
          });
        }

        setPptUrl('');
        setPptFile(null);
        setTopicTitle('');
        setTopicDesc('');
        await dataService.syncLearningResourcesFromSupabase();
        await dataService.syncPresentationsFromSupabase();
        loadData();
        setFeedback({
          type: 'success',
          message: `Presentation "${topicTitle.trim()}" saved permanently to Supabase in learning_resources! Status: ${
            isReleased ? 'RELEASED Immediately' : isScheduled ? `SCHEDULED for ${scheduleDate} at ${scheduleHour}:${scheduleMinute} ${schedulePeriod} (IST)` : isHeld ? 'ON HOLD' : 'DRAFT'
          }`
        });
        setTimeout(() => setFeedback(null), 5000);
      } else if (selectedType === 'notes') {
        let finalNotesUrl = notesDocUrl.trim();
        let fileSize: number | undefined = undefined;
        let isExternal = true;

        if (notesFile) {
          setIsUploadingNotes(true);
          const uploadRes = await storageService.uploadLearningResource(notesFile, 'notes');
          setIsUploadingNotes(false);
          if (!uploadRes.success || !uploadRes.url) {
            setFeedback({ type: 'error', message: uploadRes.error || 'Failed to upload document file to Supabase Storage.' });
            setIsSubmitting(false);
            return;
          }
          finalNotesUrl = uploadRes.url;
          fileSize = uploadRes.sizeBytes;
          isExternal = false;
        }

        if (!finalNotesUrl) {
          setFeedback({ type: 'error', message: 'Please upload a document file or provide a valid Notes / PDF URL.' });
          setIsSubmitting(false);
          return;
        }

        const savedNote = await dataService.addLearningResource({
          topic_id: resolvedTopicId,
          course_id: selectedCourseId,
          module_id: selectedModuleId,
          title: topicTitle.trim(),
          resource_type: notesResourceType || 'notes',
          url: finalNotesUrl,
          is_external: isExternal,
          file_size_bytes: fileSize,
          release_status: statusToSave,
          scheduled_release_at: scheduledIso,
        });

        setNotesDocUrl('');
        setNotesFile(null);
        setTopicTitle('');
        setTopicDesc('');
        await dataService.syncLearningResourcesFromSupabase();
        loadData();
        setFeedback({
          type: 'success',
          message: `Notes "${savedNote.title}" saved permanently to Supabase table learning_resources! Status: ${
            isReleased ? 'RELEASED Immediately' : isScheduled ? `SCHEDULED for ${scheduleDate} at ${scheduleHour}:${scheduleMinute} ${schedulePeriod} (IST)` : isHeld ? 'ON HOLD' : 'DRAFT'
          }`
        });
        setTimeout(() => setFeedback(null), 5000);
      } else if (selectedType === 'interview') {
        const iqDocTitle = topicTitle.trim().startsWith('[Interview Doc]') ? topicTitle.trim() : `[Interview Doc] ${topicTitle.trim()}`;
        const savedIq = await dataService.addLearningResource({
          topic_id: resolvedTopicId,
          course_id: selectedCourseId,
          module_id: selectedModuleId,
          title: iqDocTitle,
          resource_type: 'document',
          url: interviewDocUrl.trim(),
          is_external: true,
          release_status: statusToSave,
          scheduled_release_at: scheduledIso,
        });

        const resolved = resolveResourceUrl(interviewDocUrl, 'interview');
        payload.drive_notes_link = interviewDocUrl.trim();
        payload.doc_url = resolved.embedUrl || interviewDocUrl.trim();
        payload.pdf_url = interviewDocUrl.trim();
        await dataService.addTopic(payload);

        setInterviewDocUrl('');
        setTopicTitle('');
        setTopicDesc('');
        await dataService.syncLearningResourcesFromSupabase();
        loadData();
        setFeedback({
          type: 'success',
          message: `Interview resource "${savedIq.title}" saved permanently to Supabase in learning_resources! Status: ${
            isReleased ? 'RELEASED Immediately' : isScheduled ? `SCHEDULED for ${scheduleDate} at ${scheduleHour}:${scheduleMinute} ${schedulePeriod} (IST)` : isHeld ? 'ON HOLD' : 'DRAFT'
          }`
        });
        setTimeout(() => setFeedback(null), 5000);
      }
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

  // Quick topic creation for Notes & Resources (Supabase topics.id FK)
  const handleQuickCreateTopic = async (customTitle?: string) => {
    const titleToUse = (typeof customTitle === 'string' ? customTitle : newTopicTitle).trim();
    if (!titleToUse) {
      setFeedback({ type: 'error', message: 'Please enter a valid topic title.' });
      return;
    }
    if (!selectedCourseId || !selectedModuleId) {
      setFeedback({ type: 'error', message: 'Course and Module must be selected first.' });
      return;
    }

    setIsCreatingTopic(true);
    try {
      const topic = await dataService.addTopic({
        course_id: selectedCourseId,
        module_id: selectedModuleId,
        sub_module_id: selectedSubModuleId || undefined,
        title: titleToUse,
        description: `Topic created for curriculum notes and learning materials`,
        is_published: true,
        release_status: 'published',
        release_mode: 'immediate',
        released_at: new Date().toISOString(),
        published_at: new Date().toISOString(),
      });
      setNewTopicTitle('');
      await dataService.syncTopicsFromSupabase();
      loadData();
      setSelectedTopicId(topic.id);
      setFeedback({ type: 'success', message: `Topic "${topic.title}" created successfully in Supabase!` });
      setTimeout(() => setFeedback(null), 4000);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Error creating topic.' });
    } finally {
      setIsCreatingTopic(false);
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
          { type: 'video' as const, label: '1. Videos', icon: Video, color: 'text-rose-400', count: allUnifiedResources.filter(r => r.category === 'video').length },
          { type: 'ppt' as const, label: '2. PPT Presentations', icon: PresentationIcon, color: 'text-amber-400', count: allUnifiedResources.filter(r => r.category === 'ppt').length },
          { type: 'notes' as const, label: '3. Notes & Documents', icon: FileText, color: 'text-blue-400', count: allUnifiedResources.filter(r => r.category === 'notes').length },
          { type: 'interview' as const, label: '4. Interview Questions', icon: HelpCircle, color: 'text-emerald-400', count: allUnifiedResources.filter(r => r.category === 'interview').length },
          { type: 'flashcards' as const, label: '5. Flashcards', icon: BookOpen, color: 'text-purple-400', count: allUnifiedResources.filter(r => r.category === 'flashcards').length },
        ].map((item) => {
          const Icon = item.icon;
          const isSelected = selectedType === item.type;

          return (
            <button
              key={item.type}
              type="button"
              onClick={() => {
                setSelectedType(item.type);
                setListCategoryFilter(item.type as any);
              }}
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
                    Mode: {releaseAction === 'release' ? 'Immediate' : releaseAction === 'scheduled' ? 'Scheduled (IST)' : releaseAction === 'hold' ? 'On Hold' : 'Draft'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <label
                    className={`p-3.5 rounded-2xl border-2 flex items-start gap-3 cursor-pointer transition-all ${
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
                      <div className="text-[10px] text-[#9BAAC2] mt-0.5">
                        Instantly available to enrolled students.
                      </div>
                    </div>
                  </label>

                  <label
                    className={`p-3.5 rounded-2xl border-2 flex items-start gap-3 cursor-pointer transition-all ${
                      releaseAction === 'scheduled'
                        ? 'bg-blue-500/15 border-blue-500/50 text-blue-300 shadow-md shadow-blue-500/10'
                        : 'bg-[#0A101D] border-white/10 text-[#9BAAC2] hover:border-white/20'
                    }`}
                  >
                    <input
                      type="radio"
                      name="release_action_flashcard"
                      checked={releaseAction === 'scheduled'}
                      onChange={() => setReleaseAction('scheduled')}
                      className="mt-0.5 w-4 h-4 text-blue-500 accent-blue-500 cursor-pointer"
                    />
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-blue-400 inline-block"></span>
                        SCHEDULE Release
                      </div>
                      <div className="text-[10px] text-[#9BAAC2] mt-0.5">
                        Auto-release at specified IST time.
                      </div>
                    </div>
                  </label>

                  <label
                    className={`p-3.5 rounded-2xl border-2 flex items-start gap-3 cursor-pointer transition-all ${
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
                        PUT ON HOLD
                      </div>
                      <div className="text-[10px] text-[#9BAAC2] mt-0.5">
                        Hidden from students until released.
                      </div>
                    </div>
                  </label>

                  <label
                    className={`p-3.5 rounded-2xl border-2 flex items-start gap-3 cursor-pointer transition-all ${
                      releaseAction === 'draft'
                        ? 'bg-slate-500/15 border-slate-500/50 text-slate-300 shadow-md shadow-slate-500/10'
                        : 'bg-[#0A101D] border-white/10 text-[#9BAAC2] hover:border-white/20'
                    }`}
                  >
                    <input
                      type="radio"
                      name="release_action_flashcard"
                      checked={releaseAction === 'draft'}
                      onChange={() => setReleaseAction('draft')}
                      className="mt-0.5 w-4 h-4 text-slate-400 accent-slate-400 cursor-pointer"
                    />
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-slate-400 inline-block"></span>
                        SAVE AS DRAFT
                      </div>
                      <div className="text-[10px] text-[#9BAAC2] mt-0.5">
                        Draft resource, visible only to admins.
                      </div>
                    </div>
                  </label>
                </div>

                {releaseAction === 'scheduled' && (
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

              {/* 2. PPT PRESENTATIONS (Supabase presentations table) */}
              {selectedType === 'ppt' && (
                <div className="p-4 bg-[#15233A] rounded-2xl border border-amber-500/20 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-amber-300 block mb-1 flex items-center gap-1.5">
                        <UploadCloud className="w-4 h-4 text-amber-400" />
                        Upload PPT File (.ppt, .pptx)
                      </label>
                      <input
                        type="file"
                        accept=".ppt,.pptx,.pdf"
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          setPptFile(file);
                          if (file && !topicTitle) {
                            setTopicTitle(file.name.replace(/\.[^/.]+$/, ''));
                          }
                        }}
                        className="w-full bg-[#0A101D] border border-[#1F2E47] rounded-xl px-3 py-2 text-xs text-slate-300 file:mr-3 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-amber-500/20 file:text-amber-300 hover:file:bg-amber-500/30 cursor-pointer"
                      />
                      {pptFile && (
                        <div className="mt-1.5 flex items-center justify-between text-[11px] text-amber-300 font-mono bg-amber-500/10 px-2.5 py-1 rounded-lg">
                          <span>Selected: {pptFile.name} ({(pptFile.size / 1024 / 1024).toFixed(2)} MB)</span>
                          <button type="button" onClick={() => setPptFile(null)} className="text-slate-400 hover:text-white font-bold ml-2">✕</button>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="text-xs font-bold text-amber-300 block mb-1 flex items-center gap-1.5">
                        <PresentationIcon className="w-4 h-4 text-amber-400" />
                        Or PPT Presentation URL (Google Slides / Office 365) {!pptFile && '*'}
                      </label>
                      <input
                        type="url"
                        required={!pptFile}
                        placeholder="https://docs.google.com/presentation/d/.../edit or public .pptx link"
                        value={pptUrl}
                        onChange={(e) => setPptUrl(e.target.value)}
                        className="w-full bg-[#0A101D] border border-[#1F2E47] rounded-xl px-4 py-2.5 text-xs text-[#F0F5FF] outline-none focus:border-amber-500 font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-amber-300 block mb-1">
                        Total Number of Slides *
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={pptTotalSlides}
                        onChange={(e) => setPptTotalSlides(e.target.value)}
                        className="w-full bg-[#0A101D] border border-[#1F2E47] rounded-xl px-4 py-2 text-xs text-[#F0F5FF] outline-none focus:border-amber-500 font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 3. NOTES & DOCUMENTS (Supabase learning_resources table) */}
              {selectedType === 'notes' && (
                <div className="p-4 bg-[#15233A] rounded-2xl border border-blue-500/20 space-y-4">
                  {/* Topic Selector - Mandatory FK to public.topics.id */}
                  <div className="p-4 bg-[#0A101D] rounded-xl border border-blue-500/30 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-blue-300 uppercase tracking-wider font-mono block">
                        Target Curriculum Topic (`topics.id`) *
                      </label>
                      <span className="text-[10px] text-blue-400/80 font-mono">Mandatory Foreign Key</span>
                    </div>

                    {moduleTopics.length === 0 ? (
                      <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-2">
                        <div className="flex items-center gap-2 text-xs text-amber-300 font-semibold">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>No existing topics in this module. Create one inline to attach notes:</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder="Enter new topic title (e.g. Core System Concepts)..."
                            value={newTopicTitle}
                            onChange={(e) => setNewTopicTitle(e.target.value)}
                            className="flex-1 bg-[#15233A] border border-[#1F2E47] rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-blue-400"
                          />
                          <button
                            type="button"
                            disabled={isCreatingTopic || !newTopicTitle.trim()}
                            onClick={() => handleQuickCreateTopic()}
                            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition disabled:opacity-50"
                          >
                            {isCreatingTopic ? 'Creating...' : '+ Create Topic'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <select
                          aria-label="Select Target Curriculum Topic"
                          value={selectedTopicId}
                          onChange={(e) => setSelectedTopicId(e.target.value)}
                          className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3.5 py-2.5 text-xs text-[#F0F5FF] outline-none focus:border-blue-500 font-semibold cursor-pointer"
                        >
                          <option value="">Select Topic...</option>
                          {moduleTopics.map((topic) => (
                            <option key={topic.id} value={topic.id}>
                              {topic.title}
                            </option>
                          ))}
                        </select>
                        <div className="flex items-center justify-between text-[11px] text-[#9BAAC2]">
                          <span>Notes are saved directly to `learning_resources` linked to this topic UUID.</span>
                          <button
                            type="button"
                            onClick={() => {
                              const tName = prompt('Enter new topic title:');
                              if (tName && tName.trim()) {
                                handleQuickCreateTopic(tName.trim());
                              }
                            }}
                            className="text-blue-400 hover:text-blue-300 font-bold"
                          >
                            + Quick Add Topic
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Resource Type & Upload */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-blue-300 block mb-1 flex items-center gap-1.5">
                        <UploadCloud className="w-4 h-4 text-blue-400" />
                        Upload Document / PDF File
                      </label>
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,.txt"
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          setNotesFile(file);
                          if (file && !topicTitle) {
                            setTopicTitle(file.name.replace(/\.[^/.]+$/, ''));
                          }
                        }}
                        className="w-full bg-[#0A101D] border border-[#1F2E47] rounded-xl px-3 py-2 text-xs text-slate-300 file:mr-3 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-500/20 file:text-blue-300 hover:file:bg-blue-500/30 cursor-pointer"
                      />
                      {notesFile && (
                        <div className="mt-1.5 flex items-center justify-between text-[11px] text-blue-300 font-mono bg-blue-500/10 px-2.5 py-1 rounded-lg">
                          <span>Selected: {notesFile.name} ({(notesFile.size / 1024 / 1024).toFixed(2)} MB)</span>
                          <button type="button" onClick={() => setNotesFile(null)} className="text-slate-400 hover:text-white font-bold ml-2">✕</button>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="text-xs font-bold text-blue-300 block mb-1 flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-blue-400" />
                        Or Notes &amp; Document Web URL (Google Docs / PDF) {!notesFile && '*'}
                      </label>
                      <input
                        type="url"
                        required={!notesFile}
                        placeholder="https://docs.google.com/document/d/... or Google Drive PDF link"
                        value={notesDocUrl}
                        onChange={(e) => setNotesDocUrl(e.target.value)}
                        className="w-full bg-[#0A101D] border border-[#1F2E47] rounded-xl px-4 py-2.5 text-xs text-[#F0F5FF] outline-none focus:border-blue-500 font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-blue-300 block mb-1">
                        Resource Format Type
                      </label>
                      <select
                        aria-label="Select Notes Resource Type"
                        value={notesResourceType}
                        onChange={(e) => setNotesResourceType(e.target.value as any)}
                        className="w-full bg-[#0A101D] border border-[#1F2E47] rounded-xl px-3.5 py-2 text-xs text-[#F0F5FF] outline-none focus:border-blue-500"
                      >
                        <option value="notes">Notes</option>
                        <option value="pdf">PDF Document</option>
                        <option value="document">Document / Article</option>
                      </select>
                    </div>
                  </div>

                  <div className="p-3 bg-[#0A101D] rounded-xl border border-blue-500/20 flex items-center gap-2.5 text-xs text-blue-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Full document access enabled: students can view the entire document without page restrictions.</span>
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

                      <div className="p-3 bg-[#0A101D] rounded-xl border border-emerald-500/20 flex items-center gap-2.5 text-xs text-emerald-300">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>Full sheet access enabled: students can view the entire cheat sheet or document without restrictions.</span>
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
                    Mode: {releaseAction === 'release' ? 'Immediate' : releaseAction === 'scheduled' ? 'Scheduled (IST)' : releaseAction === 'hold' ? 'On Hold' : 'Draft'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <label
                    className={`p-3.5 rounded-2xl border-2 flex items-start gap-3 cursor-pointer transition-all ${
                      releaseAction === 'release'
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
                      <div className="text-[10px] text-[#9BAAC2] mt-0.5">
                        Instantly available to enrolled students.
                      </div>
                    </div>
                  </label>

                  <label
                    className={`p-3.5 rounded-2xl border-2 flex items-start gap-3 cursor-pointer transition-all ${
                      releaseAction === 'scheduled'
                        ? 'bg-blue-500/15 border-blue-500/50 text-blue-300 shadow-md shadow-blue-500/10'
                        : 'bg-[#0A101D] border-white/10 text-[#9BAAC2] hover:border-white/20'
                    }`}
                  >
                    <input
                      type="radio"
                      name="release_action"
                      checked={releaseAction === 'scheduled'}
                      onChange={() => setReleaseAction('scheduled')}
                      className="mt-0.5 w-4 h-4 text-blue-500 accent-blue-500 cursor-pointer"
                    />
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-blue-400 inline-block"></span>
                        SCHEDULE Release
                      </div>
                      <div className="text-[10px] text-[#9BAAC2] mt-0.5">
                        Auto-release at specified IST time.
                      </div>
                    </div>
                  </label>

                  <label
                    className={`p-3.5 rounded-2xl border-2 flex items-start gap-3 cursor-pointer transition-all ${
                      releaseAction === 'hold'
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
                        PUT ON HOLD
                      </div>
                      <div className="text-[10px] text-[#9BAAC2] mt-0.5">
                        Hidden from students until released.
                      </div>
                    </div>
                  </label>

                  <label
                    className={`p-3.5 rounded-2xl border-2 flex items-start gap-3 cursor-pointer transition-all ${
                      releaseAction === 'draft'
                        ? 'bg-slate-500/15 border-slate-500/50 text-slate-300 shadow-md shadow-slate-500/10'
                        : 'bg-[#0A101D] border-white/10 text-[#9BAAC2] hover:border-white/20'
                    }`}
                  >
                    <input
                      type="radio"
                      name="release_action"
                      checked={releaseAction === 'draft'}
                      onChange={() => setReleaseAction('draft')}
                      className="mt-0.5 w-4 h-4 text-slate-400 accent-slate-400 cursor-pointer"
                    />
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-slate-400 inline-block"></span>
                        SAVE AS DRAFT
                      </div>
                      <div className="text-[10px] text-[#9BAAC2] mt-0.5">
                        Draft resource, visible only to admins.
                      </div>
                    </div>
                  </label>
                </div>

                {releaseAction === 'scheduled' && (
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

      {/* Unified Resource Management List */}
      <div className="bg-[#101A2D] border border-[#1F2E47] rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#1F2E47]">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-[#397BFF]/10 text-[#397BFF] border border-[#397BFF]/20">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-[#F0F5FF]">
                Resource Management &amp; Publishing Control
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-white/5 text-[#9BAAC2] border border-white/10">
                {filteredUnifiedResources.length} of {allUnifiedResources.length}
              </span>
            </div>
            <p className="text-xs text-[#9BAAC2] mt-1">
              Supabase live single source of truth • Full CRUD, automatic scheduled publishing, and instant student access.
            </p>
          </div>

          {/* Quick Refresh Button */}
          <button
            type="button"
            onClick={() => {
              loadData();
              setFeedback({ type: 'success', message: 'Resource list synchronized with Supabase.' });
              setTimeout(() => setFeedback(null), 2500);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-300 hover:text-white transition shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync Live</span>
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#9BAAC2] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search resources by title, description, content or URL..."
                value={listSearchQuery}
                onChange={(e) => setListSearchQuery(e.target.value)}
                className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl pl-10 pr-9 py-2.5 text-xs text-white placeholder-[#9BAAC2]/60 outline-none focus:border-[#397BFF]"
              />
              {listSearchQuery && (
                <button
                  type="button"
                  onClick={() => setListSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Category Filter Dropdown / Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              {(
                [
                  { id: 'all', label: 'All Types' },
                  { id: 'ppt', label: 'PPT Slides' },
                  { id: 'notes', label: 'Notes & Docs' },
                  { id: 'interview', label: 'Interviews' },
                  { id: 'flashcards', label: 'Flashcards' },
                  { id: 'video', label: 'Videos' }
                ] as const
              ).map(cat => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setListCategoryFilter(cat.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                    listCategoryFilter === cat.id
                      ? 'bg-[#397BFF] text-white shadow-md shadow-[#397BFF]/25'
                      : 'bg-[#15233A] border border-white/5 text-[#9BAAC2] hover:text-white hover:bg-white/5'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Status Filter Row */}
          <div className="flex items-center gap-2 overflow-x-auto pt-1">
            <span className="text-[11px] font-bold text-[#9BAAC2] uppercase font-mono mr-1">Status:</span>
            {(
              [
                { id: 'all', label: 'All Statuses' },
                { id: 'published', label: 'Published (Active)' },
                { id: 'scheduled', label: 'Scheduled' },
                { id: 'pending', label: 'Pending / Hold' },
                { id: 'draft', label: 'Draft' }
              ] as const
            ).map(st => (
              <button
                key={st.id}
                type="button"
                onClick={() => setListStatusFilter(st.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition ${
                  listStatusFilter === st.id
                    ? 'bg-white/20 text-white border border-white/30'
                    : 'bg-[#15233A] text-[#9BAAC2] hover:text-white border border-transparent'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* Resource Cards List */}
        {filteredUnifiedResources.length === 0 ? (
          <div className="p-12 text-center rounded-2xl bg-[#15233A]/50 border border-white/5 space-y-3">
            <AlertCircle className="w-8 h-8 text-[#9BAAC2] mx-auto opacity-40" />
            <h4 className="text-sm font-bold text-white">No Learning Resources Match Your Filters</h4>
            <p className="text-xs text-[#9BAAC2] max-w-sm mx-auto">
              Try adjusting your search query, selecting "All Types" or "All Statuses", or use the creation form above to add a new resource.
            </p>
            {(listCategoryFilter !== 'all' || listStatusFilter !== 'all' || listSearchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setListCategoryFilter('all');
                  setListStatusFilter('all');
                  setListSearchQuery('');
                }}
                className="px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white transition"
              >
                Reset All Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5">
            {filteredUnifiedResources.map(item => {
              const schedIST = formatISTDateTime(item.scheduledAt);
              const createdIST = formatISTDateTime(item.createdAt);
              const updatedIST = formatISTDateTime(item.updatedAt);
              const isLive = item.releaseStatus === 'published';

              // Category styling
              let catBadgeClass = 'bg-blue-500/15 text-blue-300 border-blue-500/30';
              let catIcon = <FileText className="w-3.5 h-3.5" />;
              let catLabel = 'Notes & Docs';

              if (item.category === 'ppt') {
                catBadgeClass = 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30';
                catIcon = <PresentationIcon className="w-3.5 h-3.5" />;
                catLabel = 'PPT Presentation';
              } else if (item.category === 'interview') {
                catBadgeClass = 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
                catIcon = <HelpCircle className="w-3.5 h-3.5" />;
                catLabel = 'Interview Q&A';
              } else if (item.category === 'flashcards') {
                catBadgeClass = 'bg-purple-500/15 text-purple-300 border-purple-500/30';
                catIcon = <Sparkles className="w-3.5 h-3.5" />;
                catLabel = 'Flashcards';
              } else if (item.category === 'video') {
                catBadgeClass = 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30';
                catIcon = <Video className="w-3.5 h-3.5" />;
                catLabel = 'Video Lecture';
              }

              // Status styling
              let statusBadgeClass = 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
              let statusIcon = <CheckCircle2 className="w-3.5 h-3.5" />;
              let statusLabel = 'Published';

              if (item.releaseStatus === 'scheduled') {
                statusBadgeClass = 'bg-sky-500/15 text-sky-400 border-sky-500/30';
                statusIcon = <Clock className="w-3.5 h-3.5" />;
                statusLabel = 'Scheduled';
              } else if (item.releaseStatus === 'pending') {
                statusBadgeClass = 'bg-amber-500/15 text-amber-400 border-amber-500/30';
                statusIcon = <Lock className="w-3.5 h-3.5" />;
                statusLabel = 'Pending (Hold)';
              } else if (item.releaseStatus === 'draft') {
                statusBadgeClass = 'bg-slate-500/15 text-slate-300 border-slate-500/30';
                statusIcon = <FileCode className="w-3.5 h-3.5" />;
                statusLabel = 'Draft';
              }

              return (
                <div
                  key={`${item.sourceType}-${item.id}`}
                  className="p-5 rounded-2xl bg-[#15233A] border border-white/5 hover:border-white/20 transition space-y-3.5 shadow-sm"
                >
                  {/* Top Bar: Category, Status, Quick Toggle, and Actions */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Category Badge */}
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border ${catBadgeClass}`}>
                        {catIcon}
                        <span>{catLabel}</span>
                      </span>

                      {/* Status Badge */}
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border ${statusBadgeClass}`}>
                        {statusIcon}
                        <span>{statusLabel}</span>
                      </span>

                      {/* Quick Hold / Release toggle */}
                      <button
                        type="button"
                        onClick={() => handleToggleResourceStatus(item)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition border ${
                          isLive
                            ? 'bg-amber-500/10 text-amber-300 border-amber-500/30 hover:bg-amber-500/20'
                            : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
                        }`}
                        title={isLive ? 'Put resource on hold (lock from students)' : 'Release immediately to students'}
                      >
                        {isLive ? 'Hold' : 'Release Now'}
                      </button>
                    </div>

                    {/* Functional Action Buttons */}
                    <div className="flex items-center gap-1.5 self-end sm:self-auto">
                      {/* Preview Button */}
                      <button
                        type="button"
                        onClick={() => handlePreviewResource(item)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 hover:text-white border border-white/10 text-xs font-bold transition"
                        title="Preview Learning Resource"
                      >
                        <Eye className="w-3.5 h-3.5 text-blue-400" />
                        <span>Preview</span>
                      </button>

                      {/* Edit Button */}
                      <button
                        type="button"
                        onClick={() => openEditModalForResource(item)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border border-blue-500/30 text-xs font-bold transition"
                        title="Edit Resource Details &amp; Schedule"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>

                      {/* Delete Button */}
                      <button
                        type="button"
                        onClick={() => handleDeleteResource(item)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold transition"
                        title="Delete Permanently from Supabase"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>

                  {/* Title and Description */}
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-white tracking-wide">{item.title}</h4>
                    <p className="text-xs text-[#9BAAC2] line-clamp-2 leading-relaxed">{item.description}</p>
                  </div>

                  {/* Resource URL / Content Preview */}
                  {item.urlOrPreview && (
                    <div className="p-2.5 rounded-xl bg-[#0A101D] border border-white/5 flex items-center justify-between gap-2 overflow-hidden text-xs">
                      <span className="text-[11px] font-mono text-[#9BAAC2] truncate">
                        {item.urlOrPreview}
                      </span>
                      {item.urlOrPreview.startsWith('http') && (
                        <a
                          href={item.urlOrPreview}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#397BFF] hover:text-blue-300 shrink-0 p-1"
                          title="Open Resource URL"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  )}

                  {/* Metadata Grid (Scheduled Date, Scheduled Time, Created Date, Last Updated Date & Time) */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t border-white/5 text-[11px]">
                    <div>
                      <span className="text-[#9BAAC2] block text-[10px] font-mono">Scheduled Date:</span>
                      <strong className={`font-semibold ${item.releaseStatus === 'scheduled' ? 'text-sky-300 font-mono' : 'text-slate-300'}`}>
                        {schedIST.date}
                      </strong>
                    </div>

                    <div>
                      <span className="text-[#9BAAC2] block text-[10px] font-mono">Scheduled Time (IST):</span>
                      <strong className={`font-semibold ${item.releaseStatus === 'scheduled' ? 'text-sky-300 font-mono' : 'text-slate-300'}`}>
                        {schedIST.time}
                      </strong>
                    </div>

                    <div>
                      <span className="text-[#9BAAC2] block text-[10px] font-mono">Created Date:</span>
                      <strong className="text-slate-300 font-semibold font-mono">{createdIST.date}</strong>
                    </div>

                    <div>
                      <span className="text-[#9BAAC2] block text-[10px] font-mono">Last Updated:</span>
                      <strong className="text-slate-300 font-semibold font-mono">{updatedIST.full}</strong>
                    </div>
                  </div>
                </div>
              );
            })}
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

              {/* Release Schedule Selector for Edit Interview Question */}
              <div className="p-3.5 bg-[#0A101D] rounded-2xl border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-[11px] font-bold text-white uppercase font-mono tracking-wider">
                      RELEASE &amp; PUBLISHING AUTOMATION
                    </span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/5 text-[#9BAAC2] border border-white/10">
                    Mode: {editIqReleaseAction === 'release' ? 'Immediate' : 'Scheduled'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label
                    className={`p-2.5 rounded-xl border flex items-start gap-2 cursor-pointer transition ${
                      editIqReleaseAction === 'release'
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                        : 'bg-[#15233A] border-white/10 text-[#9BAAC2]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="edit_iq_release_action"
                      checked={editIqReleaseAction === 'release'}
                      onChange={() => setEditIqReleaseAction('release')}
                      className="mt-0.5 w-3.5 h-3.5 text-emerald-500 accent-emerald-500 cursor-pointer"
                    />
                    <div>
                      <div className="text-xs font-bold text-white">RELEASE Now</div>
                      <div className="text-[10px] text-[#9BAAC2]">Live immediately</div>
                    </div>
                  </label>

                  <label
                    className={`p-2.5 rounded-xl border flex items-start gap-2 cursor-pointer transition ${
                      editIqReleaseAction === 'hold'
                        ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                        : 'bg-[#15233A] border-white/10 text-[#9BAAC2]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="edit_iq_release_action"
                      checked={editIqReleaseAction === 'hold'}
                      onChange={() => setEditIqReleaseAction('hold')}
                      className="mt-0.5 w-3.5 h-3.5 text-amber-500 accent-amber-500 cursor-pointer"
                    />
                    <div>
                      <div className="text-xs font-bold text-white">HOLD / Schedule</div>
                      <div className="text-[10px] text-[#9BAAC2]">Release on date</div>
                    </div>
                  </label>
                </div>

                {editIqReleaseAction === 'hold' && (
                  <div className="p-3 bg-[#15233A] rounded-xl border border-white/10 space-y-2 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-[#9BAAC2] block mb-1">Release Date *</label>
                        <input
                          type="date"
                          value={editIqScheduleDate}
                          onChange={(e) => setEditIqScheduleDate(e.target.value)}
                          className="w-full bg-[#0A101D] border border-[#1F2E47] rounded-xl px-2.5 py-1.5 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-[#9BAAC2] block mb-1">Time (IST) *</label>
                        <div className="flex items-center gap-1.5">
                          <select
                            aria-label="Edit Interview Question Release Hour"
                            value={editIqScheduleHour}
                            onChange={(e) => setEditIqScheduleHour(e.target.value)}
                            className="bg-[#0A101D] border border-[#1F2E47] rounded-xl px-2 py-1.5 text-xs text-white"
                          >
                            {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map(h => (
                              <option key={h} value={h}>{h}</option>
                            ))}
                          </select>
                          <span className="text-white font-bold">:</span>
                          <select
                            aria-label="Edit Interview Question Release Minute"
                            value={editIqScheduleMinute}
                            onChange={(e) => setEditIqScheduleMinute(e.target.value)}
                            className="bg-[#0A101D] border border-[#1F2E47] rounded-xl px-2 py-1.5 text-xs text-white"
                          >
                            {['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'].map(m => (
                              <option key={m} value={m}>{m}</option>
                            ))}
                          </select>
                          <div className="flex items-center rounded-lg bg-[#0A101D] border border-[#1F2E47] p-0.5">
                            <button
                              type="button"
                              onClick={() => setEditIqSchedulePeriod('AM')}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${editIqSchedulePeriod === 'AM' ? 'bg-[#00A3FF] text-white' : 'text-[#9BAAC2]'}`}
                            >
                              AM
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditIqSchedulePeriod('PM')}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${editIqSchedulePeriod === 'PM' ? 'bg-[#00A3FF] text-white' : 'text-[#9BAAC2]'}`}
                            >
                              PM
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="text-[10px] text-[#9BAAC2] font-mono">
                      Will auto-release: <strong className="text-white">{editIqScheduleDate} at {editIqScheduleHour}:{editIqScheduleMinute} {editIqSchedulePeriod} (IST)</strong>
                    </div>
                  </div>
                )}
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
                  const isReleased = editIqReleaseAction === 'release';
                  let scheduledIso: string | undefined = undefined;
                  if (!isReleased) {
                    let hour24 = parseInt(editIqScheduleHour, 10) || 10;
                    if (editIqSchedulePeriod === 'PM' && hour24 < 12) hour24 += 12;
                    if (editIqSchedulePeriod === 'AM' && hour24 === 12) hour24 = 0;
                    const hourStr = String(hour24).padStart(2, '0');
                    const minStr = String(parseInt(editIqScheduleMinute, 10) || 0).padStart(2, '0');
                    const scheduledMs = new Date(`${editIqScheduleDate}T${hourStr}:${minStr}:00+05:30`).getTime();
                    if (isNaN(scheduledMs) || scheduledMs <= Date.now()) {
                      setFeedback({ type: 'error', message: 'Scheduled release must be set to a future date and time.' });
                      return;
                    }
                    scheduledIso = new Date(scheduledMs).toISOString();
                  }

                  try {
                    await dataService.updateInterviewQuestion(editingInterview.id, {
                      question: editIqQuestion.trim(),
                      model_answer: editIqAnswer.trim(),
                      answer: editIqAnswer.trim(),
                      role_category: editIqRole.trim(),
                      is_published: isReleased,
                      release_status: isReleased ? 'released' : 'scheduled',
                      scheduled_release_at: scheduledIso,
                      released_at: isReleased ? (editingInterview.released_at || new Date().toISOString()) : undefined
                    });
                    setEditingInterview(null);
                    loadData();
                    setFeedback({
                      type: 'success',
                      message: `Interview question updated successfully! Mode: ${
                        isReleased ? 'RELEASE Immediately' : `SCHEDULED for ${editIqScheduleDate} at ${editIqScheduleHour}:${editIqScheduleMinute} ${editIqSchedulePeriod} (IST)`
                      }`
                    });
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

      {/* Resource Preview Modal */}
      {previewModalResource && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md p-3 sm:p-6 flex items-center justify-center overflow-hidden animate-fadeIn"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewModalResource(null);
          }}
        >
          <div className="bg-[#101A2D] rounded-3xl border border-[#1F2E47] max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl relative animate-scaleUp">
            <div className="flex items-center justify-between border-b border-[#1F2E47] pb-3">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase font-mono bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  {previewModalResource.type.toUpperCase()}
                </span>
                <h3 className="text-sm font-bold text-white truncate max-w-md">
                  {previewModalResource.title}
                </h3>
              </div>
              <button
                onClick={() => setPreviewModalResource(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/5 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body depending on resource type */}
            <div className="space-y-4">
              {previewModalResource.type === 'notes' && (
                <div className="space-y-3">
                  <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-xl text-xs text-blue-200 flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-blue-400" />
                      Document View: Full Scope (Unrestricted Access — All Pages Available)
                    </span>
                    {previewModalResource.url && (
                      <a
                        href={previewModalResource.url}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 text-xs font-semibold flex items-center gap-1 transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open Original
                      </a>
                    )}
                  </div>
                  {previewModalResource.url ? (
                    <div className="min-h-[450px] border border-white/10 rounded-2xl overflow-hidden bg-[#0A101D]">
                      <SkillNovaDocumentViewer
                        url={previewModalResource.url}
                        title={previewModalResource.title}
                        resourceType="notes"
                      />
                    </div>
                  ) : (
                    <div className="p-8 text-center text-slate-400 text-xs">
                      No document link provided for this resource.
                    </div>
                  )}
                </div>
              )}

              {previewModalResource.type === 'ppt' && (
                <div className="space-y-3">
                  <div className="p-3 bg-indigo-500/10 border border-indigo-500/30 rounded-xl text-xs text-indigo-200 flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <PresentationIcon className="w-4 h-4 text-indigo-400" />
                      Presentation Slides {previewModalResource.slideStart || 1}–{previewModalResource.slideEnd || previewModalResource.totalSlides || 'All'} of {previewModalResource.totalSlides || 'Full'}
                    </span>
                    {previewModalResource.url && (
                      <a
                        href={previewModalResource.url}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 text-xs font-semibold flex items-center gap-1 transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open Presentation
                      </a>
                    )}
                  </div>
                  {previewModalResource.url ? (
                    <div className="min-h-[450px] border border-white/10 rounded-2xl overflow-hidden bg-[#0A101D]">
                      <SkillNovaDocumentViewer
                        url={previewModalResource.url}
                        title={previewModalResource.title}
                        resourceType="ppt"
                        startRange={previewModalResource.slideStart}
                        endRange={previewModalResource.slideEnd}
                        totalRange={previewModalResource.totalSlides}
                      />
                    </div>
                  ) : (
                    <div className="p-8 text-center text-slate-400 text-xs">
                      No presentation URL attached.
                    </div>
                  )}
                </div>
              )}

              {previewModalResource.type === 'video' && (
                <div className="space-y-3">
                  <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-xl text-xs text-cyan-200 flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <Video className="w-4 h-4 text-cyan-400" />
                      Video Stream &amp; Recording Preview
                    </span>
                    {previewModalResource.url && (
                      <a
                        href={previewModalResource.url}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 text-xs font-semibold flex items-center gap-1 transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Watch on Source
                      </a>
                    )}
                  </div>
                  {previewModalResource.url ? (
                    <div className="aspect-video w-full rounded-2xl overflow-hidden border border-white/10 bg-black flex items-center justify-center">
                      <iframe
                        src={resolveResourceUrl(previewModalResource.url).embedUrl || previewModalResource.url}
                        title={previewModalResource.title}
                        className="w-full h-full border-0"
                        allowFullScreen
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      />
                    </div>
                  ) : (
                    <div className="p-8 text-center text-slate-400 text-xs">
                      No video URL provided.
                    </div>
                  )}
                </div>
              )}

              {previewModalResource.type === 'interview' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-white/5">
                    <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      {previewModalResource.role || 'Full Stack Engineering'}
                    </span>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#15233A] border border-emerald-500/30 space-y-2">
                    <span className="text-[10px] font-mono font-bold uppercase text-emerald-400 tracking-wider">Interview Question</span>
                    <h4 className="text-sm font-bold text-white">{previewModalResource.question || previewModalResource.title}</h4>
                  </div>
                  <div className="p-4 rounded-2xl bg-[#0A101D] border border-white/10 space-y-2">
                    <span className="text-[10px] font-mono font-bold uppercase text-[#9BAAC2] tracking-wider">Model Answer &amp; Solution Key</span>
                    <div className="text-xs text-slate-200 leading-relaxed whitespace-pre-line font-mono bg-white/5 p-3 rounded-xl border border-white/5">
                      {previewModalResource.answer || previewModalResource.description || 'No model answer provided.'}
                    </div>
                  </div>
                </div>
              )}

              {previewModalResource.type === 'flashcards' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold uppercase ${
                      previewModalResource.difficulty === 'hard'
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : previewModalResource.difficulty === 'easy'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}>
                      Difficulty: {previewModalResource.difficulty || 'medium'}
                    </span>
                    <span className="text-xs text-purple-300 font-mono">
                      Click card below to flip between Front and Back
                    </span>
                  </div>

                  <div
                    onClick={() => setPreviewFlipped(!previewFlipped)}
                    className="min-h-[260px] p-8 rounded-3xl bg-gradient-to-br from-[#1E1238] to-[#111A30] border border-purple-500/30 shadow-2xl flex flex-col items-center justify-center text-center cursor-pointer select-none transition hover:border-purple-400/60 hover:scale-[1.01]"
                  >
                    <span className="text-[10px] font-mono uppercase tracking-widest text-purple-400 mb-2">
                      {previewFlipped ? 'Answer (Back of Card)' : 'Question (Front of Card)'}
                    </span>
                    <h4 className="text-base font-bold text-white max-w-lg leading-relaxed">
                      {previewFlipped ? previewModalResource.answer : (previewModalResource.question || previewModalResource.title)}
                    </h4>
                    <span className="mt-4 text-[11px] text-slate-400 flex items-center gap-1 font-mono">
                      <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                      Tap to flip
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-[#1F2E47]">
              <button
                type="button"
                onClick={() => setPreviewModalResource(null)}
                className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold transition"
              >
                Close Preview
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

      {/* Edit Presentation Modal */}
      {editingPresentation && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md p-3 sm:p-6 flex items-center justify-center overflow-hidden animate-fadeIn"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingPresentation(null);
          }}
        >
          <div className="bg-[#101A2D] rounded-3xl border border-[#1F2E47] max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl relative animate-scaleUp">
            <div className="flex items-center justify-between border-b border-[#1F2E47] pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-amber-400" />
                Edit PPT Presentation
              </h3>
              <button onClick={() => setEditingPresentation(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-[#F0F5FF] block mb-1">Title *</label>
                <input
                  type="text"
                  value={editPresTitle}
                  onChange={(e) => setEditPresTitle(e.target.value)}
                  className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#F0F5FF] block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editPresDesc}
                  onChange={(e) => setEditPresDesc(e.target.value)}
                  className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl p-3 text-xs text-white outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#F0F5FF] block mb-1">Presentation URL *</label>
                <input
                  type="url"
                  value={editPresUrl}
                  onChange={(e) => setEditPresUrl(e.target.value)}
                  className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-amber-400 font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#F0F5FF] block mb-1">Total Slides</label>
                <input
                  type="number"
                  min={1}
                  value={editPresTotalSlides}
                  onChange={(e) => setEditPresTotalSlides(parseInt(e.target.value, 10) || 1)}
                  className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-amber-400 font-mono"
                />
              </div>

              {/* Release Schedule Selector inside Edit Presentation */}
              <div className="p-4 bg-[#15233A] rounded-2xl border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white uppercase font-mono flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-emerald-400" />
                    RELEASE &amp; PUBLISHING AUTOMATION
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border bg-amber-500/20 text-amber-300 border-amber-500/40">
                    Mode: {editPresReleaseAction === 'release' ? 'Immediate' : editPresReleaseAction === 'scheduled' ? 'Scheduled (IST)' : editPresReleaseAction === 'hold' ? 'On Hold' : 'Draft'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <label
                    className={`p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer transition ${editPresReleaseAction === 'release'
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-bold'
                      : 'bg-[#0A101D] border-white/5 text-[#9BAAC2]'
                      }`}
                  >
                    <input
                      type="radio"
                      name="edit_pres_release_action"
                      checked={editPresReleaseAction === 'release'}
                      onChange={() => setEditPresReleaseAction('release')}
                      className="mt-0.5 w-3.5 h-3.5 text-emerald-500 accent-emerald-500"
                    />
                    <div>
                      <div className="text-xs font-bold text-white">RELEASE Immediately</div>
                      <div className="text-[10px] text-[#9BAAC2]">Instantly available</div>
                    </div>
                  </label>

                  <label
                    className={`p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer transition ${editPresReleaseAction === 'scheduled'
                      ? 'bg-blue-500/15 border-blue-500/40 text-blue-300 font-bold'
                      : 'bg-[#0A101D] border-white/5 text-[#9BAAC2]'
                      }`}
                  >
                    <input
                      type="radio"
                      name="edit_pres_release_action"
                      checked={editPresReleaseAction === 'scheduled'}
                      onChange={() => setEditPresReleaseAction('scheduled')}
                      className="mt-0.5 w-3.5 h-3.5 text-blue-500 accent-blue-500"
                    />
                    <div>
                      <div className="text-xs font-bold text-white">SCHEDULE Release</div>
                      <div className="text-[10px] text-[#9BAAC2]">Auto at IST time</div>
                    </div>
                  </label>

                  <label
                    className={`p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer transition ${editPresReleaseAction === 'hold'
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 font-bold'
                      : 'bg-[#0A101D] border-white/5 text-[#9BAAC2]'
                      }`}
                  >
                    <input
                      type="radio"
                      name="edit_pres_release_action"
                      checked={editPresReleaseAction === 'hold'}
                      onChange={() => setEditPresReleaseAction('hold')}
                      className="mt-0.5 w-3.5 h-3.5 text-amber-500 accent-amber-500"
                    />
                    <div>
                      <div className="text-xs font-bold text-white">PUT ON HOLD</div>
                      <div className="text-[10px] text-[#9BAAC2]">Hidden from students</div>
                    </div>
                  </label>

                  <label
                    className={`p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer transition ${editPresReleaseAction === 'draft'
                      ? 'bg-slate-500/15 border-slate-500/40 text-slate-300 font-bold'
                      : 'bg-[#0A101D] border-white/5 text-[#9BAAC2]'
                      }`}
                  >
                    <input
                      type="radio"
                      name="edit_pres_release_action"
                      checked={editPresReleaseAction === 'draft'}
                      onChange={() => setEditPresReleaseAction('draft')}
                      className="mt-0.5 w-3.5 h-3.5 text-slate-400 accent-slate-400"
                    />
                    <div>
                      <div className="text-xs font-bold text-white">SAVE AS DRAFT</div>
                      <div className="text-[10px] text-[#9BAAC2]">Admin draft only</div>
                    </div>
                  </label>
                </div>

                {editPresReleaseAction === 'scheduled' && (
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
                          value={editPresScheduleDate}
                          onChange={(e) => setEditPresScheduleDate(e.target.value)}
                          className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3 py-2 text-xs text-[#F0F5FF] outline-none focus:border-amber-400"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-semibold text-[#9BAAC2] block mb-1">
                          Release Time (IST) *
                        </label>
                        <div className="flex items-center gap-1.5">
                          <select
                            aria-label="Edit Presentation Hour"
                            value={editPresScheduleHour}
                            onChange={(e) => setEditPresScheduleHour(e.target.value)}
                            className="bg-[#15233A] border border-[#1F2E47] rounded-xl px-2 py-2 text-xs text-[#F0F5FF] outline-none focus:border-amber-400"
                          >
                            {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map(h => (
                              <option key={h} value={h} className="bg-[#11192A]">{h}</option>
                            ))}
                          </select>
                          <span className="text-white font-bold">:</span>
                          <select
                            aria-label="Edit Presentation Minute"
                            value={editPresScheduleMinute}
                            onChange={(e) => setEditPresScheduleMinute(e.target.value)}
                            className="bg-[#15233A] border border-[#1F2E47] rounded-xl px-2 py-2 text-xs text-[#F0F5FF] outline-none focus:border-amber-400"
                          >
                            {['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'].map(m => (
                              <option key={m} value={m} className="bg-[#11192A]">{m}</option>
                            ))}
                          </select>

                          <div className="flex items-center rounded-xl bg-[#15233A] border border-[#1F2E47] p-0.5">
                            <button
                              type="button"
                              onClick={() => setEditPresSchedulePeriod('AM')}
                              className={`px-2 py-1 rounded-lg text-xs font-bold transition ${editPresSchedulePeriod === 'AM' ? 'bg-[#00A3FF] text-white shadow-sm' : 'text-[#9BAAC2] hover:text-white'
                                }`}
                            >
                              AM
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditPresSchedulePeriod('PM')}
                              className={`px-2 py-1 rounded-lg text-xs font-bold transition ${editPresSchedulePeriod === 'PM' ? 'bg-[#00A3FF] text-white shadow-sm' : 'text-[#9BAAC2] hover:text-white'
                                }`}
                            >
                              PM
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="text-[11px] text-[#9BAAC2] font-mono bg-white/5 p-2 rounded-lg">
                      Will auto-release on: <strong className="text-white">{editPresScheduleDate} at {editPresScheduleHour}:{editPresScheduleMinute} {editPresSchedulePeriod} (IST)</strong>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#1F2E47]">
              <button
                type="button"
                onClick={() => setEditingPresentation(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#9BAAC2] bg-[#15233A]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!editPresTitle.trim()) return;
                  const isReleased = editPresReleaseAction === 'release';
                  const isScheduled = editPresReleaseAction === 'scheduled';
                  const isHeld = editPresReleaseAction === 'hold';
                  const isDraft = editPresReleaseAction === 'draft';

                  let scheduledIso: string | undefined = undefined;
                  if (isScheduled) {
                    let hour24 = parseInt(editPresScheduleHour, 10) || 10;
                    if (editPresSchedulePeriod === 'PM' && hour24 < 12) hour24 += 12;
                    if (editPresSchedulePeriod === 'AM' && hour24 === 12) hour24 = 0;
                    const hourStr = String(hour24).padStart(2, '0');
                    const minStr = String(parseInt(editPresScheduleMinute, 10) || 0).padStart(2, '0');
                    const scheduledMs = new Date(`${editPresScheduleDate}T${hourStr}:${minStr}:00+05:30`).getTime();
                    if (isNaN(scheduledMs) || scheduledMs <= Date.now()) {
                      setFeedback({ type: 'error', message: 'Scheduled release must be set to a future date and time in IST.' });
                      return;
                    }
                    scheduledIso = new Date(scheduledMs).toISOString();
                  }

                  const newStatus = isReleased ? 'released' : isScheduled ? 'scheduled' : isHeld ? 'on_hold' : 'draft';

                  try {
                    await dataService.updatePresentation(editingPresentation.id, {
                      title: editPresTitle.trim(),
                      description: editPresDesc.trim(),
                      ppt_url: editPresUrl.trim(),
                      total_slides: editPresTotalSlides || 1,
                      release_status: newStatus,
                      is_published: isReleased,
                      scheduled_release_at: isScheduled ? scheduledIso : undefined,
                      released_at: isReleased ? (editingPresentation.released_at || new Date().toISOString()) : undefined,
                      published_at: isReleased ? (editingPresentation.published_at || new Date().toISOString()) : undefined,
                    });

                    // Also check if this presentation exists in learning_resources
                    const matchingLr = existingLearningResources.find(lr => lr.id === editingPresentation.id || (lr.url && editingPresentation.ppt_url && lr.url === editingPresentation.ppt_url));
                    if (matchingLr) {
                      await dataService.updateLearningResource(matchingLr.id, {
                        title: editPresTitle.trim(),
                        url: editPresUrl.trim(),
                        release_status: newStatus,
                        scheduled_release_at: isScheduled ? scheduledIso : undefined,
                        released_at: isReleased ? (matchingLr.released_at || new Date().toISOString()) : undefined,
                        published_at: isReleased ? (matchingLr.published_at || new Date().toISOString()) : undefined,
                      });
                      await dataService.syncLearningResourcesFromSupabase();
                    }

                    setEditingPresentation(null);
                    await dataService.syncPresentationsFromSupabase();
                    loadData();
                    setFeedback({
                      type: 'success',
                      message: `Presentation "${editPresTitle.trim()}" updated successfully! Mode: ${
                        isReleased ? 'RELEASE Immediately' : isScheduled ? `SCHEDULED for ${editPresScheduleDate} at ${editPresScheduleHour}:${editPresScheduleMinute} ${editPresSchedulePeriod} (IST)` : isHeld ? 'ON HOLD' : 'DRAFT'
                      }`
                    });
                    setTimeout(() => setFeedback(null), 3500);
                  } catch (err: any) {
                    setFeedback({ type: 'error', message: err?.message || 'Failed to update presentation.' });
                  }
                }}
                className="px-5 py-2 rounded-xl bg-amber-500 text-white text-xs font-bold hover:bg-amber-600"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Learning Resource (Notes & Docs) Modal */}
      {editingLearningResource && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md p-3 sm:p-6 flex items-center justify-center overflow-hidden animate-fadeIn"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingLearningResource(null);
          }}
        >
          <div className="bg-[#101A2D] rounded-3xl border border-[#1F2E47] max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl relative animate-scaleUp">
            <div className="flex items-center justify-between border-b border-[#1F2E47] pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-blue-400" />
                Edit Notes / Document Resource
              </h3>
              <button onClick={() => setEditingLearningResource(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-[#F0F5FF] block mb-1">Title *</label>
                <input
                  type="text"
                  value={editLrTitle}
                  onChange={(e) => setEditLrTitle(e.target.value)}
                  className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-blue-400"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#F0F5FF] block mb-1">Document URL *</label>
                <input
                  type="url"
                  value={editLrUrl}
                  onChange={(e) => setEditLrUrl(e.target.value)}
                  className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-blue-400 font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#F0F5FF] block mb-1">Resource Type</label>
                <select
                  aria-label="Edit Notes Resource Type"
                  value={editLrResourceType}
                  onChange={(e) => setEditLrResourceType(e.target.value as any)}
                  className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-blue-400"
                >
                  <option value="notes">Notes</option>
                  <option value="pdf">PDF</option>
                  <option value="document">Document</option>
                </select>
              </div>

              {/* Release Schedule Selector inside Edit Notes */}
              <div className="p-4 bg-[#15233A] rounded-2xl border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white uppercase font-mono flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-emerald-400" />
                    RELEASE &amp; PUBLISHING AUTOMATION
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border bg-blue-500/20 text-blue-300 border-blue-500/40">
                    Mode: {editLrReleaseAction === 'release' ? 'Immediate' : editLrReleaseAction === 'scheduled' ? 'Scheduled (IST)' : editLrReleaseAction === 'hold' ? 'On Hold' : 'Draft'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <label
                    className={`p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer transition ${editLrReleaseAction === 'release'
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-bold'
                      : 'bg-[#0A101D] border-white/5 text-[#9BAAC2]'
                      }`}
                  >
                    <input
                      type="radio"
                      name="edit_lr_release_action"
                      checked={editLrReleaseAction === 'release'}
                      onChange={() => setEditLrReleaseAction('release')}
                      className="mt-0.5 w-3.5 h-3.5 text-emerald-500 accent-emerald-500"
                    />
                    <div>
                      <div className="text-xs font-bold text-white">RELEASE Immediately</div>
                      <div className="text-[10px] text-[#9BAAC2]">Instantly available</div>
                    </div>
                  </label>

                  <label
                    className={`p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer transition ${editLrReleaseAction === 'scheduled'
                      ? 'bg-blue-500/15 border-blue-500/40 text-blue-300 font-bold'
                      : 'bg-[#0A101D] border-white/5 text-[#9BAAC2]'
                      }`}
                  >
                    <input
                      type="radio"
                      name="edit_lr_release_action"
                      checked={editLrReleaseAction === 'scheduled'}
                      onChange={() => setEditLrReleaseAction('scheduled')}
                      className="mt-0.5 w-3.5 h-3.5 text-blue-500 accent-blue-500"
                    />
                    <div>
                      <div className="text-xs font-bold text-white">SCHEDULE Release</div>
                      <div className="text-[10px] text-[#9BAAC2]">Auto at IST time</div>
                    </div>
                  </label>

                  <label
                    className={`p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer transition ${editLrReleaseAction === 'hold'
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 font-bold'
                      : 'bg-[#0A101D] border-white/5 text-[#9BAAC2]'
                      }`}
                  >
                    <input
                      type="radio"
                      name="edit_lr_release_action"
                      checked={editLrReleaseAction === 'hold'}
                      onChange={() => setEditLrReleaseAction('hold')}
                      className="mt-0.5 w-3.5 h-3.5 text-amber-500 accent-amber-500"
                    />
                    <div>
                      <div className="text-xs font-bold text-white">PUT ON HOLD</div>
                      <div className="text-[10px] text-[#9BAAC2]">Hidden from students</div>
                    </div>
                  </label>

                  <label
                    className={`p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer transition ${editLrReleaseAction === 'draft'
                      ? 'bg-slate-500/15 border-slate-500/40 text-slate-300 font-bold'
                      : 'bg-[#0A101D] border-white/5 text-[#9BAAC2]'
                      }`}
                  >
                    <input
                      type="radio"
                      name="edit_lr_release_action"
                      checked={editLrReleaseAction === 'draft'}
                      onChange={() => setEditLrReleaseAction('draft')}
                      className="mt-0.5 w-3.5 h-3.5 text-slate-400 accent-slate-400"
                    />
                    <div>
                      <div className="text-xs font-bold text-white">SAVE AS DRAFT</div>
                      <div className="text-[10px] text-[#9BAAC2]">Admin draft only</div>
                    </div>
                  </label>
                </div>

                {editLrReleaseAction === 'scheduled' && (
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
                          value={editLrScheduleDate}
                          onChange={(e) => setEditLrScheduleDate(e.target.value)}
                          className="w-full bg-[#15233A] border border-[#1F2E47] rounded-xl px-3 py-2 text-xs text-[#F0F5FF] outline-none focus:border-blue-400"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-semibold text-[#9BAAC2] block mb-1">
                          Release Time (IST) *
                        </label>
                        <div className="flex items-center gap-1.5">
                          <select
                            aria-label="Edit Learning Resource Hour"
                            value={editLrScheduleHour}
                            onChange={(e) => setEditLrScheduleHour(e.target.value)}
                            className="bg-[#15233A] border border-[#1F2E47] rounded-xl px-2 py-2 text-xs text-[#F0F5FF] outline-none focus:border-blue-400"
                          >
                            {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map(h => (
                              <option key={h} value={h} className="bg-[#11192A]">{h}</option>
                            ))}
                          </select>
                          <span className="text-white font-bold">:</span>
                          <select
                            aria-label="Edit Learning Resource Minute"
                            value={editLrScheduleMinute}
                            onChange={(e) => setEditLrScheduleMinute(e.target.value)}
                            className="bg-[#15233A] border border-[#1F2E47] rounded-xl px-2 py-2 text-xs text-[#F0F5FF] outline-none focus:border-blue-400"
                          >
                            {['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'].map(m => (
                              <option key={m} value={m} className="bg-[#11192A]">{m}</option>
                            ))}
                          </select>

                          <div className="flex items-center rounded-xl bg-[#15233A] border border-[#1F2E47] p-0.5">
                            <button
                              type="button"
                              onClick={() => setEditLrSchedulePeriod('AM')}
                              className={`px-2 py-1 rounded-lg text-xs font-bold transition ${editLrSchedulePeriod === 'AM' ? 'bg-[#00A3FF] text-white shadow-sm' : 'text-[#9BAAC2] hover:text-white'
                                }`}
                            >
                              AM
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditLrSchedulePeriod('PM')}
                              className={`px-2 py-1 rounded-lg text-xs font-bold transition ${editLrSchedulePeriod === 'PM' ? 'bg-[#00A3FF] text-white shadow-sm' : 'text-[#9BAAC2] hover:text-white'
                                }`}
                            >
                              PM
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="text-[11px] text-[#9BAAC2] font-mono bg-white/5 p-2 rounded-lg">
                      Will auto-release on: <strong className="text-white">{editLrScheduleDate} at {editLrScheduleHour}:{editLrScheduleMinute} {editLrSchedulePeriod} (IST)</strong>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#1F2E47]">
              <button
                type="button"
                onClick={() => setEditingLearningResource(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#9BAAC2] bg-[#15233A]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!editLrTitle.trim()) return;
                  const isReleased = editLrReleaseAction === 'release';
                  const isScheduled = editLrReleaseAction === 'scheduled';
                  const isHeld = editLrReleaseAction === 'hold';
                  const isDraft = editLrReleaseAction === 'draft';

                  let scheduledIso: string | undefined = undefined;
                  if (isScheduled) {
                    let hour24 = parseInt(editLrScheduleHour, 10) || 10;
                    if (editLrSchedulePeriod === 'PM' && hour24 < 12) hour24 += 12;
                    if (editLrSchedulePeriod === 'AM' && hour24 === 12) hour24 = 0;
                    const hourStr = String(hour24).padStart(2, '0');
                    const minStr = String(parseInt(editLrScheduleMinute, 10) || 0).padStart(2, '0');
                    const scheduledMs = new Date(`${editLrScheduleDate}T${hourStr}:${minStr}:00+05:30`).getTime();
                    if (isNaN(scheduledMs) || scheduledMs <= Date.now()) {
                      setFeedback({ type: 'error', message: 'Scheduled release must be set to a future date and time in IST.' });
                      return;
                    }
                    scheduledIso = new Date(scheduledMs).toISOString();
                  }

                  const newStatus = isReleased ? 'released' : isScheduled ? 'scheduled' : isHeld ? 'on_hold' : 'draft';

                  try {
                    await dataService.updateLearningResource(editingLearningResource.id, {
                      title: editLrTitle.trim(),
                      url: editLrUrl.trim(),
                      resource_type: editLrResourceType,
                      release_status: newStatus,
                      scheduled_release_at: isScheduled ? scheduledIso : undefined,
                      released_at: isReleased ? (editingLearningResource.released_at || new Date().toISOString()) : undefined,
                      published_at: isReleased ? (editingLearningResource.published_at || new Date().toISOString()) : undefined,
                    });
                    setEditingLearningResource(null);
                    await dataService.syncLearningResourcesFromSupabase();
                    loadData();
                    setFeedback({
                      type: 'success',
                      message: `Resource "${editLrTitle.trim()}" updated successfully! Mode: ${
                        isReleased ? 'RELEASE Immediately' : isScheduled ? `SCHEDULED for ${editLrScheduleDate} at ${editLrScheduleHour}:${editLrScheduleMinute} ${editLrSchedulePeriod} (IST)` : isHeld ? 'ON HOLD' : 'DRAFT'
                      }`
                    });
                    setTimeout(() => setFeedback(null), 3500);
                  } catch (err: any) {
                    setFeedback({ type: 'error', message: err?.message || 'Failed to update resource.' });
                  }
                }}
                className="px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-500"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingItem && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md p-3 sm:p-6 flex items-center justify-center overflow-hidden animate-fadeIn"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isDeleting) setDeletingItem(null);
          }}
        >
          <div className="bg-[#101A2D] rounded-3xl border border-[#1F2E47] max-w-md w-full p-6 space-y-4 shadow-2xl relative animate-scaleUp">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Delete Learning Resource?</h3>
                <span className="text-[11px] font-mono text-rose-400 uppercase font-semibold">
                  {deletingItem.type.toUpperCase()} • Permanent Action
                </span>
              </div>
            </div>

            <p className="text-xs text-[#9BAAC2] leading-relaxed">
              Are you sure you want to permanently delete <strong className="text-white">&ldquo;{deletingItem.title}&rdquo;</strong> from Supabase?
              This will remove the record from the database and immediately revoke student access. Associated storage files will be cleaned up safely.
            </p>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-[#1F2E47]">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeletingItem(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#9BAAC2] hover:text-white bg-[#15233A] hover:bg-[#1E2E4A] transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-600/30 transition disabled:opacity-50 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeleting ? 'Deleting...' : 'Confirm Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResourcePublishingPage;
