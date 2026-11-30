import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Calendar, Video, Presentation, FileText,
  Sparkles, ArrowLeft, Download, Eye, Loader2, Image as ImageIcon, AlertCircle
} from 'lucide-react';
import { dataService } from '../../services/dataService';
import { storageService } from '../../services/storageService';
import { EmbeddedVideoPlayer } from '../../components/resource/EmbeddedVideoPlayer';
import { SkillNovaDocumentViewer } from '../../components/resource/SkillNovaDocumentViewer';
import type { SaturdaySpecial, SaturdaySpecialResource } from '../../types';

export const StudentSaturdaySpecialPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [sessions, setSessions] = useState<SaturdaySpecial[]>([]);
  const [activeSession, setActiveSession] = useState<SaturdaySpecial | null>(null);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [loadingUrls, setLoadingUrls] = useState(false);
  const [resourceError, setResourceError] = useState<string | null>(null);
  const [previewResource, setPreviewResource] = useState<SaturdaySpecialResource | null>(null);
  const [activeDocViewer, setActiveDocViewer] = useState<{
    type: 'notes' | 'pdf';
    url: string;
    title: string;
    subtitle: string;
  } | null>(null);

  const activeSessionIdRef = useRef<string | null>(null);

  useEffect(() => {
    activeSessionIdRef.current = activeSession?.id || null;
    setActiveDocViewer(null);
  }, [activeSession?.id]);

  useEffect(() => {
    const targetSessionId = searchParams.get('session');
    void dataService.syncSaturdaySpecialsFromSupabase();
    void dataService.syncSaturdaySpecialResourcesFromSupabase();

    const update = () => {
      const nowMs = Date.now();
      const all = dataService.getSaturdaySpecials();
      const released = all.filter((s) => {
        if (s.release_status === 'hold' || s.release_status === 'held' || s.is_published === false) return false;
        if (s.release_status === 'scheduled') {
          return s.scheduled_release_at ? new Date(s.scheduled_release_at).getTime() <= nowMs : false;
        }
        return true;
      });
      setSessions(released);

      // If a deep-link target session is provided and we haven't set an active session yet, auto-select it
      if (!activeSessionIdRef.current && targetSessionId) {
        const target = released.find((s) => s.id === targetSessionId);
        if (target) {
          activeSessionIdRef.current = target.id;
          setActiveSession(target);
          return;
        }
      }

      if (activeSessionIdRef.current) {
        const refreshed = released.find((s) => s.id === activeSessionIdRef.current) || null;
        setActiveSession(refreshed);
      }
    };

    update();
    return dataService.subscribe(update);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const nowMsRef = useRef(Date.now());

  // Filter published resources & resolve fresh signed URLs on-demand for permanent storage files
  // Uses nowMsRef (not new Date() inline) to satisfy React Compiler purity lint
  const visibleResources = React.useMemo(() => {
    if (!activeSession?.resources) return [];
    const nowMs = nowMsRef.current;
    return activeSession.resources.filter((r) => {
      if (r.release_status === 'hold' || r.is_published === false) return false;
      if (r.release_status === 'scheduled' && r.scheduled_release_at) {
        return Date.parse(r.scheduled_release_at) <= nowMs;
      }
      return true;
    });
  }, [activeSession]);

  useEffect(() => {
    let cancelled = false;
    const resolveAll = async () => {
      const storageBacked = visibleResources.filter((r) => r.storage_bucket && r.storage_path);
      if (storageBacked.length === 0) {
        setSignedUrls({});
        return;
      }
      setLoadingUrls(true);
      setResourceError(null);
      try {
        const entries = await Promise.all(
          storageBacked.map(async (r) => {
            const url = await storageService.getSignedStorageUrl(
              r.storage_bucket!,
              r.storage_path!,
              3600
            );
            return [r.id, url] as const;
          })
        );
        if (!cancelled) {
          setSignedUrls(Object.fromEntries(entries.filter(([, u]) => Boolean(u))));
        }
      } catch (e: any) {
        if (!cancelled) {
          setResourceError(e?.message || 'Unable to generate temporary access link.');
        }
      } finally {
        if (!cancelled) setLoadingUrls(false);
      }
    };
    void resolveAll();
    return () => {
      cancelled = true;
    };
  }, [visibleResources]);

  const handleDownloadResource = async (res: SaturdaySpecialResource) => {
    setResourceError(null);
    if (res.storage_bucket && res.storage_path) {
      const downloadUrl = await storageService.getSignedStorageUrl(
        res.storage_bucket,
        res.storage_path,
        3600,
        res.file_name || res.title
      );
      if (!downloadUrl) {
        setResourceError(`Unable to generate download link for "${res.title}". Please retry.`);
        return;
      }
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = res.file_name || res.title;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }

    if (res.external_url) {
      window.open(res.external_url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-16 max-w-6xl mx-auto">
      {/* If an active session is selected, display the detailed session workshop portal */}
      {activeSession ? (
        <div className="space-y-6 animate-fadeIn">
          {/* Back Button */}
          <button
            onClick={() => setActiveSession(null)}
            className="inline-flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-[#00A3FF] transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Saturday Special Workshops</span>
          </button>

          {/* Session Banner */}
          <div className="dark-section dark-card bg-[#101A2D] rounded-3xl border border-[#1F2E47] p-6 sm:p-8 space-y-4 shadow-xl">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-3 py-1 rounded-full font-bold bg-[#397BFF]/20 text-[#77B4FF] border border-[#397BFF]/30 font-mono">
                {activeSession.category}
              </span>
              <span className="text-[#9BAAC2] font-mono flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#397BFF]" /> {activeSession.session_date || activeSession.date || 'Live Session'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-[#F0F5FF] tracking-tight">
              {activeSession.title}
            </h1>

            <p className="text-xs sm:text-sm text-[#9BAAC2] leading-relaxed max-w-3xl">
              {activeSession.description}
            </p>

            {activeSession.speaker && (
              <div className="text-xs text-slate-400 font-mono">
                Session Mentor: <strong className="text-white">{activeSession.speaker}</strong> {activeSession.speaker_role ? `(${activeSession.speaker_role})` : ''}
              </div>
            )}
          </div>

          {/* 1. SESSION RECORDING (EmbeddedVideoPlayer with Expand / Theatre Mode) */}
          {(activeSession.recording_url || activeSession.recordingUrl) && (
            <div className="dark-card bg-[#101A2D] rounded-3xl border border-[#1F2E47] p-3.5 sm:p-5 md:p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center shrink-0">
                    <Video className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-bold text-[#F0F5FF] truncate">Session Masterclass Recording</h3>
                    <p className="text-[11px] sm:text-xs text-[#9BAAC2] truncate">High-definition full length workshop lecture</p>
                  </div>
                </div>
                <span className="text-[10px] sm:text-[11px] font-mono px-2.5 py-1 rounded-md bg-rose-500/10 text-rose-300 border border-rose-500/20 shrink-0 whitespace-nowrap">
                  Full Session
                </span>
              </div>

              <div className="video-list">
                <div className="video-item-card bg-slate-900/60 dark:bg-[#060B18] rounded-2xl p-2.5 sm:p-4 border border-slate-700/50 dark:border-white/10 shadow-md space-y-2.5">
                  <div className="flex items-center justify-between gap-2 px-1">
                    <div className="min-w-0">
                      <h4 className="text-xs sm:text-sm font-bold text-white truncate">
                        {activeSession.title}
                      </h4>
                      <p className="text-[10px] sm:text-xs text-[#9BAAC2] truncate">
                        {activeSession.category} • Saturday Special Masterclass
                      </p>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-300 border border-rose-500/20 shrink-0">
                      Full Session
                    </span>
                  </div>
                  <EmbeddedVideoPlayer
                    url={activeSession.recording_url || activeSession.recordingUrl || ''}
                    title={activeSession.title}
                    subtitle={`${activeSession.category} • Saturday Special`}
                  />
                </div>
              </div>
            </div>
          )}

          {/* 2. PPT SLIDES (SkillNovaDocumentViewer with slide navigation) */}
          {(activeSession.ppt_url || activeSession.slides_url) && (
            <div className="dark-card bg-[#101A2D] rounded-3xl border border-[#1F2E47] p-3.5 sm:p-5 md:p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0">
                    <Presentation className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-bold text-[#F0F5FF] truncate">Presentation Slide Deck</h3>
                    <p className="text-[11px] sm:text-xs text-[#9BAAC2] truncate">In-platform slide viewer with controls</p>
                  </div>
                </div>
                <span className="text-[10px] sm:text-[11px] font-mono px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-300 border border-amber-500/20 shrink-0 whitespace-nowrap">
                  Interactive PPT
                </span>
              </div>

              <SkillNovaDocumentViewer
                url={activeSession.ppt_url || activeSession.slides_url || ''}
                title={`${activeSession.title} - Slide Deck`}
                resourceType="ppt"
              />
            </div>
          )}

          {/* 3. NOTES / PDF */}
          {(activeSession.notes_url || activeSession.doc_url) && (
            <div className="dark-card bg-[#101A2D] rounded-3xl border border-[#1F2E47] p-3.5 sm:p-5 md:p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-[#F0F5FF]">Notes / PDF Documents</h4>
                    <p className="text-xs text-[#9BAAC2]">Official lecture notes, handouts, and session whitepaper</p>
                  </div>
                </div>
                <span className="text-[11px] font-mono px-2.5 py-1 rounded-md bg-blue-500/10 text-blue-300 border border-blue-500/20">
                  Notes & PDF
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {activeSession.notes_url && (
                  <button
                    type="button"
                    onClick={() => {
                      if (activeDocViewer?.type === 'notes') {
                        setActiveDocViewer(null);
                      } else {
                        setActiveDocViewer({
                          type: 'notes',
                          url: activeSession.notes_url!,
                          title: `${activeSession.title} - Session Lecture Notes`,
                          subtitle: 'Official Session Notes (Google Docs / Markdown)'
                        });
                      }
                    }}
                    className={`p-4 rounded-2xl text-left border transition group flex items-center justify-between cursor-pointer ${
                      activeDocViewer?.type === 'notes'
                        ? 'bg-[#1F2E47] border-[#397BFF] text-white shadow-lg shadow-[#397BFF]/10'
                        : 'bg-[#15233A] hover:bg-[#1F2E47] text-[#77B4FF] border-white/5'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-[#397BFF]/20 text-[#397BFF]">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white group-hover:text-[#77B4FF] transition flex items-center gap-1.5">
                          Session Lecture Notes
                          {activeDocViewer?.type === 'notes' && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#00A3FF]/20 text-[#00A3FF] border border-[#00A3FF]/40">Active</span>
                          )}
                        </div>
                        <div className="text-[10px] text-[#9BAAC2]">
                          {activeDocViewer?.type === 'notes' ? 'Viewing inside SkillNova' : 'Click to view inside SkillNova'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#00A3FF] group-hover:underline">
                      <Eye className="w-4 h-4" />
                      <span>{activeDocViewer?.type === 'notes' ? 'Close' : 'Read Notes'}</span>
                    </div>
                  </button>
                )}

                {activeSession.doc_url && (
                  <button
                    type="button"
                    onClick={() => {
                      if (activeDocViewer?.type === 'pdf') {
                        setActiveDocViewer(null);
                      } else {
                        setActiveDocViewer({
                          type: 'pdf',
                          url: activeSession.doc_url!,
                          title: `${activeSession.title} - Reference PDF Document`,
                          subtitle: 'Downloadable Official Reference Material'
                        });
                      }
                    }}
                    className={`p-4 rounded-2xl text-left border transition group flex items-center justify-between cursor-pointer ${
                      activeDocViewer?.type === 'pdf'
                        ? 'bg-[#1F2E47] border-emerald-500 text-white shadow-lg shadow-emerald-500/10'
                        : 'bg-[#15233A] hover:bg-[#1F2E47] text-emerald-300 border-white/5'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white group-hover:text-emerald-300 transition flex items-center gap-1.5">
                          Reference PDF Document
                          {activeDocViewer?.type === 'pdf' && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">Active</span>
                          )}
                        </div>
                        <div className="text-[10px] text-[#9BAAC2]">
                          {activeDocViewer?.type === 'pdf' ? 'Viewing inside SkillNova' : 'Click to open PDF inside SkillNova'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400 group-hover:underline">
                      <Eye className="w-4 h-4" />
                      <span>{activeDocViewer?.type === 'pdf' ? 'Close' : 'View PDF'}</span>
                    </div>
                  </button>
                )}
              </div>

              {/* In-App Integrated Document / PDF Viewer (Zero external redirection) */}
              {activeDocViewer && (
                <div className="mt-4 pt-4 border-t border-[#1F2E47] space-y-3 animate-fadeIn">
                  <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#0B1530] border border-[#1F2E47]">
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <div className={`p-2 rounded-xl shrink-0 ${activeDocViewer.type === 'pdf' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-[#397BFF]/20 text-[#397BFF]'}`}>
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="overflow-hidden">
                        <div className="text-xs font-bold text-white truncate">{activeDocViewer.title}</div>
                        <div className="text-[10px] text-[#9BAAC2] truncate">{activeDocViewer.subtitle} • SkillNova In-App Document Viewer</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setActiveDocViewer(null)}
                        className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Close Viewer</span>
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl overflow-hidden border border-[#1F2E47] bg-[#060B18]">
                    <SkillNovaDocumentViewer
                      url={activeDocViewer.url}
                      title={activeDocViewer.title}
                      resourceType={activeDocViewer.type === 'pdf' ? 'pdf' : 'notes'}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 4. PERMANENT UPLOADED LEARNING MATERIALS (PPT, PDF, Notes, DOC/DOCX, Videos, Images) */}
          {(visibleResources.length > 0 || loadingUrls) && (
            <div className="dark-card bg-[#101A2D] rounded-3xl border border-[#1F2E47] p-3.5 sm:p-5 md:p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#00A3FF]/20 text-[#00A3FF] border border-[#00A3FF]/30 flex items-center justify-center">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-[#F0F5FF]">Uploaded Session Files & Materials</h4>
                    <p className="text-xs text-[#9BAAC2]">Permanently stored PPTs, PDFs, DOC/DOCX, Notes, Videos, and Diagrams</p>
                  </div>
                </div>
                {loadingUrls && <Loader2 className="w-4 h-4 text-[#00A3FF] animate-spin" />}
              </div>

              {resourceError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{resourceError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {visibleResources.map((res) => {
                  const accessUrl = signedUrls[res.id] || res.external_url || '';
                  const isVideo = res.resource_type === 'video';
                  const isImage = res.resource_type === 'image';
                  const isActivePreview = previewResource?.id === res.id;

                  return (
                    <div
                      key={res.id}
                      className="p-4 rounded-2xl bg-[#15233A] border border-white/10 space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded bg-[#00A3FF]/20 text-[#77B4FF] font-mono text-[10px] font-bold uppercase">
                            {res.resource_type}
                          </span>
                          {res.file_size_bytes && (
                            <span className="text-[10px] font-mono text-[#9BAAC2]">
                              {res.file_size_bytes >= 1048576
                                ? `${(res.file_size_bytes / 1048576).toFixed(2)} MB`
                                : `${Math.max(1, Math.round(res.file_size_bytes / 1024))} KB`}
                            </span>
                          )}
                        </div>
                        <h5 className="text-sm font-bold text-white">{res.title}</h5>
                        {res.description && (
                          <p className="text-xs text-[#9BAAC2] leading-relaxed">{res.description}</p>
                        )}
                        {res.file_name && (
                          <p className="text-[10px] font-mono text-slate-400 truncate">{res.file_name}</p>
                        )}
                      </div>

                      {isImage && accessUrl && (
                        <div className="rounded-xl overflow-hidden border border-white/10 bg-[#080F1D]">
                          <img src={accessUrl} alt={res.title} className="w-full max-h-48 object-contain" />
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                        {accessUrl && !isImage && (
                          <button
                            type="button"
                            onClick={() => setPreviewResource(isActivePreview ? null : res)}
                            className="flex-1 py-2 px-3 rounded-xl bg-[#00A3FF]/20 hover:bg-[#00A3FF]/30 text-[#77B4FF] border border-[#00A3FF]/30 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{isActivePreview ? 'Hide Preview' : isVideo ? 'Watch Video' : 'Open Material'}</span>
                          </button>
                        )}
                        {isImage && accessUrl && (
                          <button
                            type="button"
                            onClick={() => setPreviewResource(isActivePreview ? null : res)}
                            className="flex-1 py-2 px-3 rounded-xl bg-[#00A3FF]/20 hover:bg-[#00A3FF]/30 text-[#77B4FF] border border-[#00A3FF]/30 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                          >
                            <ImageIcon className="w-3.5 h-3.5" />
                            <span>{isActivePreview ? 'Hide Image' : 'View Image'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDownloadResource(res)}
                          className="py-2 px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download</span>
                        </button>
                      </div>

                      {isActivePreview && accessUrl && (
                        <div className="pt-2">
                          {isVideo ? (
                            <EmbeddedVideoPlayer
                              url={accessUrl}
                              title={res.title}
                              subtitle={res.file_name || 'Saturday Special Video'}
                            />
                          ) : (
                            <SkillNovaDocumentViewer
                              url={accessUrl}
                              title={res.title}
                              resourceType={
                                res.resource_type === 'ppt'
                                  ? 'ppt'
                                  : res.resource_type === 'pdf'
                                    ? 'pdf'
                                    : 'notes'
                              }
                            />
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* SESSIONS CATALOG GRID */
        <>
          {/* Header Banner */}
          <div className="rounded-3xl bg-gradient-to-r from-[#176BFF] via-[#00A3FF] to-[#00D9FF] p-6 md:p-8 text-white shadow-xl shadow-[#00A3FF]/20 relative overflow-hidden">
            <div className="absolute right-0 top-0 w-80 h-80 bg-white/10 rounded-full blur-2xl pointer-events-none" />
            <div className="relative z-10 max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-bold font-mono">
                <Sparkles className="w-3.5 h-3.5" />
                WEEKEND MASTERCLASSES & WORKSHOPS
              </div>
              <h1 className="text-2xl md:text-3xl font-black tracking-tight">
                Saturday Special Sessions
              </h1>
              <p className="text-xs md:text-sm text-white/90 leading-relaxed">
                Live technical deep-dives on Generative AI, Distributed Systems, WebAssembly, and Cloud Architecture with industry practitioners.
              </p>
            </div>
          </div>

          {/* Sessions Grid */}
          {sessions.length === 0 ? (
            <div className="dark-card bg-[#101A2D] border border-white/10 rounded-3xl p-12 text-center text-[#9BAAC2] space-y-3">
              <Sparkles className="w-10 h-10 text-[#397BFF] mx-auto opacity-60" />
              <h4 className="text-base font-bold text-[#F0F5FF]">No Saturday Specials Scheduled Yet</h4>
              <p className="text-xs">Upcoming workshops will appear here as soon as published by instructors.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {sessions.map((session) => (
                <div
                  key={session.id}
                  className="dark-card bg-[#101A2D] rounded-3xl border border-[#1F2E47] overflow-hidden p-6 space-y-4 shadow-xl hover:border-[#397BFF]/40 transition flex flex-col justify-between group"
                >
                  <div className="space-y-4">
                    <div className="relative h-48 rounded-2xl overflow-hidden border border-[#1F2E47]">
                      <img
                        src={session.cover_image || session.coverImageUrl || 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800'}
                        alt={session.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                      />
                      <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/80 backdrop-blur-md text-[10px] font-bold text-white font-mono border border-white/20">
                        {session.category}
                      </div>
                      <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-[#176BFF] text-[10px] font-bold text-white font-mono shadow-md">
                        {session.session_date || session.date}
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-black text-[#F0F5FF] group-hover:text-[#77B4FF] transition">
                        {session.title}
                      </h3>
                      {session.speaker && (
                        <div className="text-xs text-[#9BAAC2] mt-0.5 font-mono">
                          Speaker: <strong className="text-white">{session.speaker}</strong> {session.speaker_role ? `(${session.speaker_role})` : ''}
                        </div>
                      )}
                      <p className="text-xs text-[#9BAAC2] mt-2 line-clamp-2 leading-relaxed">
                        {session.description}
                      </p>
                    </div>
                  </div>

                  {/* Actions & Launch Workshop Portal */}
                  <div className="pt-3 border-t border-[#1F2E47] flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-[#9BAAC2]">
                      {(session.recording_url || session.recordingUrl) && (
                        <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-300 border border-rose-500/20">
                          Recording
                        </span>
                      )}
                      {(session.ppt_url || session.slides_url) && (
                        <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20">
                          PPT
                        </span>
                      )}
                      {(session.notes_url || session.doc_url) && (
                        <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-300 border border-blue-500/20">
                          Notes / PDF
                        </span>
                      )}
                      {session.resources && session.resources.length > 0 && (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                          {session.resources.length} File{session.resources.length === 1 ? '' : 's'}
                        </span>
                      )}
                    </div>

                    <button
                      onClick={() => setActiveSession(session)}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#176BFF] to-[#00A3FF] hover:opacity-95 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-[#00A3FF]/20 transition hover:scale-102"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Open Session</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default StudentSaturdaySpecialPage;
