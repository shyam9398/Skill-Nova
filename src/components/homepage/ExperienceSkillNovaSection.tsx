import React, { useState, useEffect } from 'react';
import {
  Play, Sparkles, ExternalLink, MessageCircle, BookOpen,
  Layers, UserPlus, Loader2, AlertCircle, RefreshCw
} from 'lucide-react';
import { dataService } from '../../services/dataService';
import type { HomepageSettings, Course } from '../../types';

export const ExperienceSkillNovaSection: React.FC<{
  onOpenAccessRequest?: (courseTitle?: string) => void;
}> = ({ onOpenAccessRequest }) => {
  const [settings, setSettings] = useState<HomepageSettings>(dataService.getHomepageSettings());
  const [courses, setCourses] = useState<Course[]>(() =>
    dataService.getCourses().filter((c) => c.is_published)
  );
  const [loadState, setLoadState] = useState(() => dataService.getCoursesLoadState());
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [selectedCourseForCurriculum, setSelectedCourseForCurriculum] = useState<Course | null>(null);

  useEffect(() => {
    const update = () => {
      setSettings(dataService.getHomepageSettings());
      const activeCourses = dataService.getCourses().filter((c) => c.is_published);
      setCourses(activeCourses);
      setLoadState(dataService.getCoursesLoadState());
      setSelectedCourseForCurriculum((prev) => {
        if (prev && activeCourses.some((c) => c.id === prev.id)) {
          return activeCourses.find((c) => c.id === prev.id) || null;
        }
        return activeCourses[0] || null;
      });
    };
    const unsubscribe = dataService.subscribe(update);
    void dataService.syncCoursesFromSupabase();
    void dataService.syncHomepageFromSupabase();
    update();
    return unsubscribe;
  }, []);

  // Helper to convert YouTube, Vimeo, or Google Drive URL to an embeddable URL
  const getEmbedUrl = (rawUrl: string): string => {
    if (!rawUrl) return '';

    // YouTube
    const ytMatch = rawUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
    if (ytMatch && ytMatch[1]) {
      return `https://www.youtube-nocookie.com/embed/${ytMatch[1]}?autoplay=1&rel=0&playsinline=1&modestbranding=1&enablejsapi=1`;
    }

    // Vimeo
    const vimeoMatch = rawUrl.match(/vimeo\.com\/(?:video\/)?([0-9]+)/);
    if (vimeoMatch && vimeoMatch[1]) {
      return `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1&playsinline=1`;
    }

    // Google Drive
    const gDriveMatch = rawUrl.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (gDriveMatch && gDriveMatch[1]) {
      return `https://drive.google.com/file/d/${gDriveMatch[1]}/preview`;
    }

    return rawUrl;
  };

  const embedUrl = getEmbedUrl(settings.demo_video_url);

  return (
    <section className="py-12 space-y-20">
      {/* 1. Experience SkillNova - Demo Video Section */}
      {settings.demo_video_is_active && settings.demo_video_url && (
        <div className="space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E1EEFD] dark:bg-[#00A8FF]/20 text-[#176BFF] dark:text-[#00E5FF] text-xs font-mono font-bold border border-[#00D9FF]/40">
              <Sparkles className="w-3.5 h-3.5 text-[#00D9FF]" />
              <span>EXPERIENCE SKILLNOVA</span>
            </div>
            <h2 className="text-3xl font-black text-[#15243B] dark:text-[#F4F7FF]">
              {settings.demo_video_title || 'SkillNova Learning Experience Walkthrough'}
            </h2>
            <p className="text-xs sm:text-sm text-[#73839B] dark:text-[#9BAAC5] leading-relaxed">
              {settings.demo_video_description ||
                'Watch how SkillNova transforms student careers through hands-on technical training, live mentor reviews, and production project builds.'}
            </p>
          </div>

          {/* Video Player Card */}
          <div className="dark-section dark-card max-w-4xl mx-auto rounded-3xl bg-[#080E1C] border border-[#00D9FF]/30 p-2 sm:p-3 shadow-2xl shadow-[#00A3FF]/20 overflow-hidden">
            <div className="video-wrapper video-container relative aspect-video rounded-2xl overflow-hidden bg-black w-full">
              {isPlaying ? (
                <iframe
                  src={embedUrl}
                  title={settings.demo_video_title || 'SkillNova Demo Video'}
                  className="absolute inset-0 w-full h-full border-0 block"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div className="absolute inset-0 w-full h-full group cursor-pointer" onClick={() => setIsPlaying(true)}>
                  {/* Poster / Thumbnail */}
                  <img
                    src="https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1200&auto=format&fit=crop&q=80"
                    alt="Demo Video Thumbnail"
                    className="w-full h-full object-cover filter brightness-75 group-hover:scale-102 transition duration-500"
                  />

                  {/* Play Button Overlay */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 sm:gap-3 bg-black/30 group-hover:bg-black/20 transition p-4 text-center">
                    <div className="w-12 h-12 sm:w-16 sm:h-16 md:w-20 md:h-20 rounded-full bg-gradient-to-tr from-[#176BFF] via-[#00A3FF] to-[#00D9FF] p-1 shadow-2xl shadow-[#00A3FF]/50 group-hover:scale-110 transition transform shrink-0">
                      <div className="w-full h-full bg-[#080E1C] rounded-full flex items-center justify-center pl-0.5 sm:pl-1">
                        <Play className="w-5 h-5 sm:w-7 sm:h-7 md:w-8 md:h-8 text-white fill-white" />
                      </div>
                    </div>
                    <span className="text-[11px] sm:text-xs md:text-sm font-bold text-white tracking-wide uppercase font-mono">
                      Click to Play Demo
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. Prominent Course Listing Section with Fee, Duration, Timeline, Curriculum & Enroll */}
      <div className="space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E1EEFD] dark:bg-[#00A8FF]/20 text-[#176BFF] dark:text-[#00E5FF] text-xs font-mono font-bold border border-[#00D9FF]/40">
            <BookOpen className="w-3.5 h-3.5 text-[#00A3FF]" />
            <span>INDUSTRY CERTIFICATION COHORTS</span>
          </div>
          <h2 className="text-3xl font-black text-[#15243B] dark:text-[#F4F7FF]">
            Available Programs & Live Tracks
          </h2>
          <p className="text-xs sm:text-sm text-[#73839B] dark:text-[#9BAAC5]">
            Configured by SkillNova administration. Review curriculum modules and join the official cohort WhatsApp community.
          </p>
        </div>

        {/* Dynamic Course Cards Grid with Loading, Error & Empty States */}
        {loadState.loading && courses.length === 0 ? (
          <div className="max-w-lg mx-auto rounded-3xl bg-white dark:bg-[#0D1833] border border-[#DFE9F6] dark:border-white/10 p-10 text-center space-y-3 shadow-xs">
            <Loader2 className="w-8 h-8 text-[#176BFF] dark:text-[#00A8FF] animate-spin mx-auto" />
            <p className="text-sm font-bold text-[#15243B] dark:text-[#F4F7FF]">
              Loading courses...
            </p>
            <p className="text-xs text-[#73839B] dark:text-[#9BAAC5]">
              Fetching published programs from SkillNova database.
            </p>
          </div>
        ) : loadState.error && courses.length === 0 ? (
          <div className="max-w-lg mx-auto rounded-3xl bg-white dark:bg-[#0D1833] border border-red-200 dark:border-red-500/30 p-10 text-center space-y-4 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[#15243B] dark:text-[#F4F7FF]">
                Unable to load courses
              </h3>
              <p className="text-xs text-[#73839B] dark:text-[#9BAAC5]">
                {loadState.error}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void dataService.syncCoursesFromSupabase()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#176BFF] hover:bg-[#1258d4] text-white text-xs font-bold transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        ) : courses.length === 0 ? (
          <div className="max-w-lg mx-auto rounded-3xl bg-white dark:bg-[#0D1833] border border-[#DFE9F6] dark:border-white/10 p-12 text-center space-y-3 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-[#EAF3FF] dark:bg-[#00A8FF]/15 text-[#176BFF] dark:text-[#00E5FF] flex items-center justify-center mx-auto">
              <BookOpen className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-[#15243B] dark:text-[#F4F7FF]">
              No courses available yet.
            </h3>
            <p className="text-xs text-[#73839B] dark:text-[#9BAAC5] leading-relaxed">
              Courses published by SkillNova administration will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
            {courses.map((course) => {
              const courseCurriculum = course.curriculum_text || dataService.getCourseCurriculum(course.id);
              const feeDisplay = String(course.course_fee || course.fee || '').trim();
              const timelineDisplay = (course.timeline || (course.duration_weeks ? `${course.duration_weeks} Weeks` : '')).trim();
              const thumbnailSrc = course.thumbnail || course.thumbnail_url;

              return (
                <div
                  key={course.id}
                  className="rounded-3xl bg-white dark:bg-[#0D1833] border border-[#DFE9F6] dark:border-white/10 hover:border-[#00D9FF] dark:hover:border-[#00D9FF] shadow-lg shadow-[#00A3FF]/5 hover:shadow-2xl hover:shadow-[#00A3FF]/15 transition duration-300 flex flex-col justify-between overflow-hidden group transform hover:-translate-y-1"
                >
                  <div>
                    {/* Course Thumbnail */}
                    <div className="relative h-52 overflow-hidden bg-[#EAF3FF] dark:bg-[#060B18] flex items-center justify-center">
                      {thumbnailSrc ? (
                        <img
                          src={thumbnailSrc}
                          alt={course.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                        />
                      ) : (
                        <BookOpen className="w-12 h-12 text-[#176BFF]/40 dark:text-[#00A8FF]/40" />
                      )}
                      {course.category && (
                        <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#15243B]/80 backdrop-blur-md text-[10px] font-mono font-bold text-[#00D9FF] border border-[#00D9FF]/30">
                          {course.category}
                        </div>
                      )}
                      {feeDisplay && (
                        <div className="absolute bottom-3 right-3 px-3.5 py-1.5 rounded-xl bg-white/95 dark:bg-[#0B1530]/95 backdrop-blur-md text-xs font-black text-emerald-600 dark:text-emerald-400 shadow-md">
                          {feeDisplay}
                        </div>
                      )}
                      {timelineDisplay && (
                        <div className="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-black/70 backdrop-blur-md text-[10px] font-mono text-white">
                          {timelineDisplay}
                        </div>
                      )}
                    </div>

                    {/* Card Content */}
                    <div className="p-6 space-y-4">
                      <div>
                        <h3 className="text-lg font-black text-[#15243B] dark:text-[#F4F7FF] group-hover:text-[#176BFF] dark:group-hover:text-[#00A8FF] transition line-clamp-1">
                          {course.title}
                        </h3>
                        {course.description && (
                          <p className="text-xs text-[#73839B] dark:text-[#9BAAC5] line-clamp-2 mt-1 leading-relaxed">
                            {course.description}
                          </p>
                        )}
                      </div>

                      {/* Timeline & Duration Badges */}
                      {(course.duration_weeks > 0 || course.mentor_name) && (
                        <div className="flex items-center justify-between text-[11px] text-[#73839B] dark:text-[#9BAAC5] bg-[#F5F9FF] dark:bg-[#070D1E] p-2.5 rounded-xl border border-[#DFE9F6] dark:border-white/10">
                          {course.duration_weeks > 0 && (
                            <span>Duration: <strong className="text-[#15243B] dark:text-[#F4F7FF]">{course.duration_weeks} Weeks</strong></span>
                          )}
                          {course.mentor_name && (
                            <span>Mentor: <strong className="text-[#15243B] dark:text-[#F4F7FF]">{course.mentor_name}</strong></span>
                          )}
                        </div>
                      )}

                      {/* Curriculum Overview */}
                      {courseCurriculum && (
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-bold text-[#176BFF] dark:text-[#00A8FF] uppercase tracking-wider block">
                            Curriculum Overview:
                          </span>
                          <div className="bg-[#FAFCFF] dark:bg-[#070D1E] p-3 rounded-xl border border-[#DFE9F6] dark:border-white/10 text-xs font-mono text-[#15243B] dark:text-[#F4F7FF] line-clamp-4 leading-relaxed whitespace-pre-line max-h-28 overflow-y-auto">
                            {courseCurriculum}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Actions: Enroll Button -> WhatsApp Invitation & Student Access Modal */}
                  <div className="p-6 pt-0 space-y-2">
                    {settings.whatsapp_group_url && (
                      <a
                        href={settings.whatsapp_group_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 transition transform active:scale-98"
                      >
                        <MessageCircle className="w-4 h-4 fill-white" />
                        <span>Enroll • Join WhatsApp Cohort</span>
                        <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                      </a>
                    )}

                    {onOpenAccessRequest && (
                      <button
                        type="button"
                        onClick={() => onOpenAccessRequest(course.title)}
                        className="w-full py-2.5 rounded-xl bg-[#F5F9FF] dark:bg-[#070D1E] hover:bg-[#EAF3FF] dark:hover:bg-[#0D1833] border border-[#DFE9F6] dark:border-white/10 text-xs font-bold text-[#176BFF] dark:text-[#00E5FF] flex items-center justify-center gap-1.5 transition"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Request Student Access</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Prominent Full-Width Curriculum Showcase Section */}
      {courses.length > 0 && (
        <div className="dark-section dark-card max-w-6xl mx-auto rounded-3xl bg-[#080E1C] border border-[#00D9FF]/30 p-6 md:p-10 shadow-2xl space-y-6 text-white relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/10">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00D9FF]/20 text-[#00D9FF] text-xs font-mono font-bold border border-[#00D9FF]/40 mb-1">
                <Layers className="w-3.5 h-3.5" />
                ACADEMIC BLUEPRINT
              </div>
              <h3 className="text-2xl font-black text-white">
                Detailed Curriculum Syllabus
              </h3>
              <p className="text-xs text-[#9BAAC2] mt-0.5">
                Inspect module descriptions and learning outcomes directly as configured by our academic team.
              </p>
            </div>

            {/* Course Selector Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {courses.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCourseForCurriculum(c)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                    (selectedCourseForCurriculum?.id || courses[0].id) === c.id
                      ? 'bg-[#176BFF] text-white shadow-xs'
                      : 'bg-white/5 text-[#9BAAC2] hover:text-white'
                  }`}
                >
                  {c.title}
                </button>
              ))}
            </div>
          </div>

          {/* Curriculum Content Viewer */}
          <div className="bg-[#101A2D] rounded-2xl border border-white/10 p-5 md:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#00D4B8] font-mono uppercase tracking-wider">
                {selectedCourseForCurriculum?.title || courses[0]?.title} • Complete Module Outline
              </span>
              {(selectedCourseForCurriculum?.course_fee || selectedCourseForCurriculum?.fee) && (
                <span className="text-xs font-mono text-emerald-400 font-bold">
                  {selectedCourseForCurriculum?.course_fee || selectedCourseForCurriculum?.fee}
                </span>
              )}
            </div>

            <pre className="text-xs sm:text-sm font-mono text-[#E0EBF7] leading-relaxed whitespace-pre-wrap font-sans bg-[#080E1C] p-4 rounded-xl border border-white/5 max-h-96 overflow-y-auto">
              {selectedCourseForCurriculum?.curriculum_text ||
                dataService.getCourseCurriculum(selectedCourseForCurriculum?.id || courses[0]?.id) ||
                'Curriculum outline has not been published for this course yet.'}
            </pre>
          </div>
        </div>
      )}
    </section>
  );
};

export default ExperienceSkillNovaSection;
