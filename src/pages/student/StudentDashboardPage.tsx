import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Flame, TrendingUp, CheckCircle2,
  BookOpen, Layers, Video, Presentation, FileText,
  HelpCircle, Lock, Unlock, ChevronRight,
  Code2, ArrowUpRight, Award, Clock, Loader2
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { dataService } from '../../services/dataService';
import { InteractiveDashboardRoadmap } from '../../components/dashboard/InteractiveDashboardRoadmap';
import { StudentNotificationTicker } from '../../components/dashboard/StudentNotificationTicker';
import { StudentLiveMeetingBanner } from '../../components/dashboard/StudentLiveMeetingBanner';
import type { Course, CourseModule, Quiz, QuizAttempt, StudentRoadmapProgress, TickerAnnouncement, HomepageSettings, StudentDashboardAnalytics, PracticalSubmission } from '../../types';

export const StudentDashboardPage: React.FC = () => {
  const { currentUser } = useAuth();
  const studentId = currentUser?.id || '';

  const [isSyncing, setIsSyncing] = useState<boolean>(() => !dataService.isInitialSyncDone());
  const [enrolledCourses, setEnrolledCourses] = useState<Course[]>([]);
  const [modulesByCourse, setModulesByCourse] = useState<Record<string, CourseModule[]>>({});
  const [roadmapByCourse, setRoadmapByCourse] = useState<Record<string, StudentRoadmapProgress>>({});
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([]);
  const [practicals, setPracticals] = useState<PracticalSubmission[]>([]);
  const [roadmapProgress, setRoadmapProgress] = useState<StudentRoadmapProgress>(() =>
    dataService.getStudentRoadmapProgress(studentId)
  );
  const [tickerAnnouncements, setTickerAnnouncements] = useState<TickerAnnouncement[]>([]);
  const [homepageSettings, setHomepageSettings] = useState<HomepageSettings>(dataService.getHomepageSettings());
  const [analytics, setAnalytics] = useState<StudentDashboardAnalytics>(() =>
    dataService.getStudentAnalytics(studentId)
  );

  useEffect(() => {
    const load = () => {
      const courses = currentUser ? dataService.getEnrolledCoursesForStudent(studentId) : [];
      setEnrolledCourses(courses);

      const modsMap: Record<string, CourseModule[]> = {};
      const rmMap: Record<string, StudentRoadmapProgress> = {};
      courses.forEach(c => {
        modsMap[c.id] = dataService.getModulesForCourse(c.id);
        rmMap[c.id] = dataService.getStudentRoadmapProgress(studentId, c.id);
      });
      setModulesByCourse(modsMap);
      setRoadmapByCourse(rmMap);

      setQuizzes(dataService.getQuizzesList());
      setQuizAttempts(studentId ? dataService.getQuizAttemptsForStudent(undefined, studentId) : []);
      setPracticals(studentId ? dataService.getStudentPracticalSubmissions(studentId) : []);
      setTickerAnnouncements(studentId ? dataService.getStudentTickerAnnouncements(studentId) : []);
      setHomepageSettings(dataService.getHomepageSettings());
      setAnalytics(dataService.getStudentAnalytics(studentId));
      setIsSyncing(!dataService.isInitialSyncDone());
      if (courses.length > 0) {
        setRoadmapProgress(dataService.getStudentRoadmapProgress(studentId, courses[0].id));
      } else {
        setRoadmapProgress(dataService.getStudentRoadmapProgress(studentId));
      }
    };

    const unsub = dataService.subscribe(load);
    load();
    void dataService.syncAllFromSupabase().finally(() => {
      setIsSyncing(false);
      load();
    });
    void dataService.syncHomepageFromSupabase();

    const releaseTimer = window.setInterval(() => {
      dataService.checkScheduledReleases();
      load();
    }, 15000);

    return () => {
      unsub();
      window.clearInterval(releaseTimer);
    };
  }, [currentUser, studentId]);

  // Real, Student-Specific Dynamic Calculations
  const {
    overallProgress,
    currentStreak,
    longestStreak,
    activeLearningDays,
    completedModulesCount,
    pendingModulesCount,
    averageQuizScore,
    totalXP,
    xpAvailable,
    hasXpRecords,
    scholarLevel,
    activityHeatmap,
    recentActivities,
  } = analytics;

  const last7DaysActivitiesCount = activityHeatmap
    .slice(-7)
    .reduce((sum, d) => sum + d.count, 0);

  const recentContentItems = [
    ...recentActivities.map((act) => ({
      id: act.id,
      title: act.item_title || act.activity_type.replace(/_/g, ' '),
      subtitle: act.activity_type.replace(/_/g, ' '),
      timestamp: act.created_at,
    })),
    ...practicals.map((p) => ({
      id: p.id,
      title: p.course_title ? `${p.course_title} (${p.practical_id})` : `Python Lab (${p.practical_id})`,
      subtitle: `Code Lab • ${p.status}`,
      timestamp: p.updated_at || p.created_at,
    })),
  ]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 6);

  return (
    <div className="space-y-6 animate-fadeIn max-w-7xl mx-auto pb-16 text-black dark:text-[#F0F5FF]">
      {/* 0. Real-time Scrolling Notification / Course Release Announcement Ticker */}
      <StudentNotificationTicker announcements={tickerAnnouncements} />

      {/* 0.5. Daily Live Class / Meeting Room Banner */}
      <StudentLiveMeetingBanner
        meetingUrl={homepageSettings.live_meeting_url}
        meetingTitle={homepageSettings.live_meeting_title}
        meetingTime={homepageSettings.live_meeting_time}
        isActive={homepageSettings.live_meeting_is_active}
        isDaily={homepageSettings.live_meeting_is_daily_recurring}
      />

      {/* 1. Welcome & High-Impact Analytics Banner */}
      <div className="dark-section dark-card rounded-3xl bg-gradient-to-r from-[#0E1729] via-[#15233A] to-[#0A101D] border border-white/10 p-6 md:p-8 shadow-2xl relative overflow-hidden text-white">
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#00D4B8]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-[#397BFF]/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-[#397BFF]/20 text-[#77B4FF] border border-[#397BFF]/30">
                {currentUser?.full_name || 'STUDENT PORTAL'}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {currentStreak > 0 ? `${currentStreak}-Day Streak Active` : '0-Day Streak'}
              </span>
              {currentUser?.email && (
                <span className="text-xs text-[#9BAAC2] font-mono">
                  {currentUser.email}
                </span>
              )}
              {isSyncing && (
                <span className="text-[11px] text-[#00D4B8] font-mono flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Syncing...
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white !text-white">
              Student Learning Command Center
            </h1>
            <p className="text-xs sm:text-sm text-[#9BAAC2] leading-relaxed">
              Track your enrolled courses, active revision streaks, completed engineering modules, and quiz performance from your live learning record.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/student/python-lab"
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#00D4B8] to-[#00A3FF] hover:opacity-95 text-black text-xs font-black shadow-lg shadow-[#00D4B8]/20 flex items-center gap-2 transition hover:scale-102"
            >
              <Code2 className="w-4 h-4 text-black" />
              <span>Launch Python Lab</span>
            </Link>

            <Link
              to="/student/quizzes"
              className="px-4 py-2.5 rounded-xl bg-[#15233A] hover:bg-[#1F2E47] border border-white/10 text-xs font-bold text-white flex items-center gap-2 transition"
            >
              <HelpCircle className="w-4 h-4 text-[#77B4FF]" />
              <span>Practice MCQs</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 2. Primary Learning Metrics (Analytics-First Row) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        <div className="dark-section dark-card p-4 rounded-2xl bg-[#101A2D] border border-white/10 space-y-1">
          <span className="text-[10px] font-bold text-[#77B4FF] uppercase tracking-wider block">Progress</span>
          <div className="text-xl font-black text-[#00D4B8]">{overallProgress}%</div>
          <span className="text-[10px] text-slate-200 dark:text-[#9BAAC2] font-semibold block" style={{ color: '#CBD5E1' }}>
            {enrolledCourses.length > 0 ? 'Overall track' : 'No courses'}
          </span>
        </div>

        <div className="dark-section dark-card p-4 rounded-2xl bg-[#101A2D] border border-white/10 space-y-1">
          <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block flex items-center gap-1">
            <Flame className="w-3 h-3 fill-amber-400" />
            Current
          </span>
          <div className="text-xl font-black text-amber-300">{currentStreak} Days</div>
          <span className="text-[10px] text-slate-200 dark:text-[#9BAAC2] font-semibold block" style={{ color: '#CBD5E1' }}>Learning streak</span>
        </div>

        <div className="dark-section dark-card p-4 rounded-2xl bg-[#101A2D] border border-white/10 space-y-1">
          <span className="text-[10px] font-bold text-[#77B4FF] uppercase tracking-wider block">Longest</span>
          <div className="text-xl font-black text-white">{longestStreak} Days</div>
          <span className="text-[10px] text-slate-200 dark:text-[#9BAAC2] font-semibold block" style={{ color: '#CBD5E1' }}>Best record</span>
        </div>

        <div className="dark-section dark-card p-4 rounded-2xl bg-[#101A2D] border border-white/10 space-y-1">
          <span className="text-[10px] font-bold text-[#77B4FF] uppercase tracking-wider block">Active Days</span>
          <div className="text-xl font-black text-[#397BFF]">{activeLearningDays}</div>
          <span className="text-[10px] text-slate-200 dark:text-[#9BAAC2] font-semibold block" style={{ color: '#CBD5E1' }}>Recorded days</span>
        </div>

        <div className="dark-section dark-card p-4 rounded-2xl bg-[#101A2D] border border-white/10 space-y-1">
          <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">Completed</span>
          <div className="text-xl font-black text-emerald-300">{completedModulesCount}</div>
          <span className="text-[10px] text-slate-200 dark:text-[#9BAAC2] font-semibold block" style={{ color: '#CBD5E1' }}>Modules done</span>
        </div>

        <div className="dark-section dark-card p-4 rounded-2xl bg-[#101A2D] border border-white/10 space-y-1">
          <span className="text-[10px] font-bold text-amber-300 uppercase tracking-wider block">Pending</span>
          <div className="text-xl font-black text-amber-200">{pendingModulesCount}</div>
          <span className="text-[10px] text-slate-200 dark:text-[#9BAAC2] font-semibold block" style={{ color: '#CBD5E1' }}>In syllabus</span>
        </div>

        <div className="dark-section dark-card p-4 rounded-2xl bg-[#101A2D] border border-white/10 space-y-1">
          <span className="text-[10px] font-bold text-[#77B4FF] uppercase tracking-wider block">Quiz Avg</span>
          <div className="text-xl font-black text-[#00D4B8]">
            {quizAttempts.length > 0 ? `${averageQuizScore}%` : '—'}
          </div>
          <span className="text-[10px] text-slate-200 dark:text-[#9BAAC2] font-semibold block" style={{ color: '#CBD5E1' }}>
            {quizAttempts.length > 0 ? `${quizAttempts.length} attempt${quizAttempts.length > 1 ? 's' : ''}` : 'No attempts yet'}
          </span>
        </div>

        <div className="dark-section dark-card p-4 rounded-2xl bg-[#101A2D] border border-white/10 space-y-1">
          <span className="text-[10px] font-bold text-purple-400 uppercase tracking-wider block">Skill XP</span>
          {xpAvailable && hasXpRecords ? (
            <>
              <div className="text-xl font-black text-purple-300">{totalXP}</div>
              <span className="text-[10px] text-slate-200 dark:text-[#9BAAC2] font-semibold block" style={{ color: '#CBD5E1' }}>
                {scholarLevel}
              </span>
            </>
          ) : (
            <>
              <div className="text-xl font-black text-slate-400">—</div>
              <span className="text-[10px] text-slate-300 dark:text-[#9BAAC2] font-semibold block" style={{ color: '#CBD5E1' }}>
                No XP data yet
              </span>
            </>
          )}
        </div>
      </div>

      {/* 3. Contribution-Style Streak Grid (Fluorescent Blue Shades) */}
      <div className="dark-section rounded-3xl bg-[#101A2D] border border-[#1F2E47] p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h3 className="text-sm font-extrabold text-[#F0F5FF] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#00D4B8]" />
              Learning Activity & Streak Heatmap (Last 12 Weeks)
            </h3>
            <p className="text-xs text-[#9BAAC2]">
              {activeLearningDays > 0
                ? 'Active module completions, lab submissions, and quiz attempts recorded in Supabase.'
                : 'No learning activity recorded yet. Complete a quiz, module, or lab to build your streak.'}
            </p>
          </div>

          <div className="flex items-center gap-2 text-[10px] text-[#9BAAC2] font-mono">
            <span>Less</span>
            <div className="w-3 h-3 rounded-xs bg-[#15233A] border border-white/5" />
            <div className="w-3 h-3 rounded-xs bg-[#176BFF]/30" />
            <div className="w-3 h-3 rounded-xs bg-[#176BFF]" />
            <div className="w-3 h-3 rounded-xs bg-[#00D4B8]" />
            <div className="w-3 h-3 rounded-xs bg-[#00F0FF] shadow-xs shadow-[#00F0FF]/50" />
            <span>More Active</span>
          </div>
        </div>

        {/* The Grid of Small Dark Boxes */}
        <div className="p-4 bg-[#0A101D] rounded-2xl border border-white/5 overflow-x-auto">
          <div className="grid grid-flow-col grid-rows-7 gap-1.5 w-max">
            {activityHeatmap.map((box) => {
              const bgClass =
                box.level === 0
                  ? 'bg-[#15233A] border border-white/5'
                  : box.level === 1
                  ? 'bg-[#176BFF]/35'
                  : box.level === 2
                  ? 'bg-[#176BFF]'
                  : 'bg-[#00D4B8] shadow-xs shadow-[#00D4B8]/40';

              return (
                <div
                  key={box.dayNumber}
                  title={`${box.date}: ${box.count > 0 ? `${box.count} learning activity session${box.count > 1 ? 's' : ''} completed` : 'No activity'}`}
                  className={`w-3.5 h-3.5 rounded-xs transition-transform hover:scale-125 cursor-pointer ${bgClass}`}
                />
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between text-xs text-[#9BAAC2] pt-1 gap-2">
          <span>Active Learning Days: <strong className="text-white font-mono">{activeLearningDays} Days</strong></span>
          <span>Current Streak: <strong className="text-amber-400 font-mono">{currentStreak} Days</strong></span>
          <span>Longest Streak: <strong className="text-[#00D4B8] font-mono">{longestStreak} Days</strong></span>
          <span>Last 7 Days: <strong className="text-[#77B4FF] font-mono">{last7DaysActivitiesCount} Activities</strong></span>
        </div>
      </div>

      {/* 4. PROMINENT FEATURE: Interactive Learning Roadmap */}
      {enrolledCourses.length > 0 && (
        <InteractiveDashboardRoadmap
          course={enrolledCourses[0]}
          modules={modulesByCourse[enrolledCourses[0].id] || []}
          roadmapProgress={roadmapProgress}
        />
      )}

      {/* 5. PROMINENT SECTION: My Learning Curriculum (Full-Width Dashboard Section) */}
      <div className="dark-section rounded-3xl bg-[#101A2D] border border-[#1F2E47] p-6 md:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1F2E47]">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-[#00D4B8]/15 text-[#00D4B8] border border-[#00D4B8]/30 mb-1">
              <BookOpen className="w-3.5 h-3.5" />
              ASSIGNED SYLLABUS ROADMAP
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              My Learning Curriculum
            </h2>
            <p className="text-xs text-[#9BAAC2] mt-0.5">
              Module progression, released lesson materials, and courses enrolled for your account.
            </p>
          </div>

          <div className="text-right">
            <span className="text-xs text-[#9BAAC2] font-mono block">Enrolled Programs</span>
            <span className="text-sm font-bold text-[#77B4FF]">{enrolledCourses.length} Active Track{enrolledCourses.length === 1 ? '' : 's'}</span>
          </div>
        </div>

        {/* Course-by-Course Curriculum Display */}
        {enrolledCourses.length === 0 ? (
          <div className="p-8 text-center bg-[#0A101D] rounded-2xl border border-white/5 text-[#9BAAC2] text-xs">
            No enrolled courses found for your account yet. Contact your administrator to get enrolled.
          </div>
        ) : (
          enrolledCourses.map((course) => {
            const courseMods = modulesByCourse[course.id] || [];
            const courseRoadmap = roadmapByCourse[course.id];
            const completedSet = new Set(courseRoadmap?.completed_sub_modules || []);

            return (
              <div
                key={course.id}
                className="dark-card bg-[#0A101D] rounded-3xl border border-white/10 p-6 space-y-6"
              >
                {/* Course Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/5">
                  <div className="flex items-center gap-4">
                    {(course.thumbnail || course.thumbnail_url) ? (
                      <img
                        src={course.thumbnail || course.thumbnail_url}
                        alt={course.title}
                        className="w-16 h-16 rounded-2xl object-cover border border-white/10 shadow-md shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-2xl bg-[#15233A] border border-white/10 flex items-center justify-center shrink-0">
                        <BookOpen className="w-7 h-7 text-[#77B4FF]" />
                      </div>
                    )}
                    <div>
                      {course.category && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#77B4FF] font-mono">
                          {course.category}
                        </span>
                      )}
                      <h3 className="text-lg font-extrabold text-white">{course.title}</h3>
                      <div className="text-xs text-[#9BAAC2] flex flex-wrap items-center gap-3 mt-0.5">
                        {(course.timeline || course.duration_weeks > 0) && (
                          <span>Timeline: <strong className="text-white">{course.timeline || `${course.duration_weeks} Weeks`}</strong></span>
                        )}
                        {course.mentor_name && (
                          <>
                            <span>•</span>
                            <span>Mentor: <strong className="text-white">{course.mentor_name}</strong></span>
                          </>
                        )}
                        <span>•</span>
                        <span>Progress: <strong className="text-[#00D4B8]">{courseRoadmap?.progress_percentage || 0}%</strong></span>
                      </div>
                    </div>
                  </div>

                  <Link
                    to={`/student/courses/${course.id}`}
                    className="px-4 py-2 rounded-xl bg-[#15233A] hover:bg-[#1F2E47] border border-white/10 text-xs font-bold text-[#77B4FF] hover:text-white flex items-center gap-1.5 transition self-start sm:self-auto"
                  >
                    <span>Open Full Course Workspace</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {/* Modules Progression Grid */}
                <div className="space-y-3">
                  <span className="text-xs font-bold text-[#77B4FF] uppercase tracking-wider block">
                    Curriculum Modules Progression ({courseMods.length} Module{courseMods.length === 1 ? '' : 's'})
                  </span>

                  {courseMods.length === 0 ? (
                    <div className="p-6 text-center rounded-2xl bg-[#101A2D] border border-white/5 text-xs text-[#9BAAC2]">
                      No modules have been added to this course yet.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {courseMods.map((module, idx) => {
                        const subMods = module.sub_modules || [];
                        const modTopics = module.topics || [];
                        const isCompleted = subMods.length > 0
                          ? subMods.every((sm) => completedSet.has(sm.id))
                          : completedSet.has(module.id);
                        const hasReleasedTopic = modTopics.some(
                          (t) => t.is_published && t.release_status === 'released'
                        );
                        const isUnlocked = isCompleted || hasReleasedTopic || subMods.length > 0;

                        const hasVideos = modTopics.some((t) => Boolean(t.recording_link || t.recording_url));
                        const hasPpts = modTopics.some((t) => Boolean(t.ppt_url));
                        const hasNotes = modTopics.some((t) => Boolean(t.drive_notes_link || t.pdf_url));
                        const hasFlashcards = modTopics.some((t) => t.has_flashcards);
                        const hasQuizzes = quizzes.some((q) => q.module_id === module.id);
                        const hasAnyResources = hasVideos || hasPpts || hasNotes || hasFlashcards || hasQuizzes;

                        return (
                          <div
                            key={module.id}
                            className={`p-4 rounded-2xl border transition flex flex-col justify-between ${
                              isUnlocked
                                ? 'bg-[#15233A] border-white/10 hover:border-[#397BFF]/40'
                                : 'bg-[#101A2D]/50 border-white/5 opacity-75'
                            }`}
                          >
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-white/5 text-[#77B4FF]">
                                  Module {idx + 1}
                                </span>

                                <div className="flex items-center gap-1.5">
                                  {isCompleted ? (
                                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full flex items-center gap-1">
                                      <CheckCircle2 className="w-3 h-3" />
                                      Completed
                                    </span>
                                  ) : isUnlocked ? (
                                    <span className="text-[10px] font-bold text-[#00D4B8] bg-[#00D4B8]/10 px-2 py-0.5 rounded-full flex items-center gap-1">
                                      <Unlock className="w-3 h-3" />
                                      Unlocked
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-bold text-[#9BAAC2] bg-white/5 px-2 py-0.5 rounded-full flex items-center gap-1">
                                      <Lock className="w-3 h-3" />
                                      Locked
                                    </span>
                                  )}
                                </div>
                              </div>

                              <h4 className="text-sm font-bold text-white line-clamp-1">{module.title}</h4>
                              {module.description && (
                                <p className="text-[11px] text-[#9BAAC2] line-clamp-2">
                                  {module.description}
                                </p>
                              )}
                            </div>

                            {/* Available Resources Badges in this module */}
                            <div className="pt-3 border-t border-white/5 flex items-center justify-between text-xs mt-3">
                              <div className="flex items-center gap-2">
                                {hasVideos && (
                                  <span title="Video Recording" className="p-1.5 rounded-lg bg-rose-500/15 text-rose-400">
                                    <Video className="w-3.5 h-3.5" />
                                  </span>
                                )}
                                {hasPpts && (
                                  <span title="Presentation Slides" className="p-1.5 rounded-lg bg-amber-500/15 text-amber-400">
                                    <Presentation className="w-3.5 h-3.5" />
                                  </span>
                                )}
                                {hasNotes && (
                                  <span title="Notes / PDF" className="p-1.5 rounded-lg bg-blue-500/15 text-blue-400">
                                    <FileText className="w-3.5 h-3.5" />
                                  </span>
                                )}
                                {hasFlashcards && (
                                  <span title="Flashcards" className="p-1.5 rounded-lg bg-purple-500/15 text-purple-400">
                                    <Layers className="w-3.5 h-3.5" />
                                  </span>
                                )}
                                {hasQuizzes && (
                                  <span title="Assessment Quiz" className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-400">
                                    <HelpCircle className="w-3.5 h-3.5" />
                                  </span>
                                )}
                                {!hasAnyResources && (
                                  <span className="text-[10px] text-[#9BAAC2]">No materials yet</span>
                                )}
                              </div>

                              {isUnlocked ? (
                                <Link
                                  to={`/student/courses/${course.id}`}
                                  className="text-[11px] font-bold text-[#00D4B8] hover:underline flex items-center gap-1"
                                >
                                  <span>Study</span>
                                  <ChevronRight className="w-3 h-3" />
                                </Link>
                              ) : (
                                <span className="text-[11px] text-[#9BAAC2]">Scheduled</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 6. Recent Quiz Results & Recently Accessed Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Quiz Results */}
        <div className="dark-section rounded-3xl bg-[#101A2D] border border-[#1F2E47] p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#F0F5FF] flex items-center gap-2">
              <Award className="w-4 h-4 text-[#00D4B8]" />
              Recent Quiz Results
            </h3>
            <Link to="/student/quizzes" className="text-xs font-bold text-[#77B4FF] hover:underline">
              View All
            </Link>
          </div>

          {quizAttempts.length === 0 ? (
            <div className="p-6 text-center rounded-2xl bg-[#0A101D] border border-white/5 text-xs text-[#9BAAC2]">
              No quiz attempts recorded yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {quizAttempts.slice(0, 5).map((attempt) => {
                const quizObj = quizzes.find((q) => q.id === attempt.quiz_id);
                return (
                  <div
                    key={attempt.id}
                    className="p-3.5 rounded-2xl bg-[#0A101D] border border-white/5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">
                        {quizObj?.title || 'Quiz Assessment'}
                      </p>
                      <p className="text-[11px] text-[#9BAAC2] font-mono">
                        {new Date(attempt.completed_at).toLocaleDateString()} • {attempt.is_practice ? 'Practice' : 'Official'}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs font-black text-[#00D4B8] font-mono block">
                        {attempt.score}/{attempt.total_marks}
                      </span>
                      <span className="text-[10px] text-[#9BAAC2] font-mono">
                        {Math.round(attempt.accuracy ?? 0)}% accuracy
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recently Accessed Content */}
        <div className="dark-section rounded-3xl bg-[#101A2D] border border-[#1F2E47] p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#F0F5FF] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#77B4FF]" />
              Recently Accessed Content
            </h3>
          </div>

          {recentContentItems.length === 0 ? (
            <div className="p-6 text-center rounded-2xl bg-[#0A101D] border border-white/5 text-xs text-[#9BAAC2]">
              No recently accessed content recorded yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentContentItems.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl bg-[#0A101D] border border-white/5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{item.title}</p>
                    <p className="text-[11px] text-[#9BAAC2] capitalize">{item.subtitle}</p>
                  </div>
                  <span className="text-[10px] text-[#9BAAC2] font-mono shrink-0">
                    {new Date(item.timestamp).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentDashboardPage;
