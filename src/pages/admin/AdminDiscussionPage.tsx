import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  MessageSquare, UserCheck,
  AlertCircle, Send, Trash2, Filter, User, ThumbsUp, MessageCircle
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { dataService } from '../../services/dataService';
import type { DiscussionPost, DiscussionReply, MentorRequest } from '../../types';

export const AdminDiscussionPage: React.FC = () => {
  const { currentUser, role } = useAuth();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<'mentor_requests' | 'general_moderation'>(() =>
    searchParams.get('tab') === 'general_moderation' || searchParams.get('post')
      ? 'general_moderation'
      : 'mentor_requests'
  );
  const [mentorRequests, setMentorRequests] = useState<MentorRequest[]>([]);
  const [discussions, setDiscussions] = useState<DiscussionPost[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<MentorRequest | null>(null);
  const [selectedPost, setSelectedPost] = useState<DiscussionPost | null>(null);
  const [postReplies, setPostReplies] = useState<DiscussionReply[]>([]);
  const [mentorReplyText, setMentorReplyText] = useState('');
  const [communityReplyText, setCommunityReplyText] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [actionError, setActionError] = useState<string | null>(null);
  const [isSendingMentorReply, setIsSendingMentorReply] = useState(false);
  const [isSendingCommunityReply, setIsSendingCommunityReply] = useState(false);

  const selectedRequestIdRef = useRef<string | null>(null);
  const selectedPostIdRef = useRef<string | null>(null);

  useEffect(() => {
    selectedRequestIdRef.current = selectedRequest?.id || null;
  }, [selectedRequest?.id]);

  useEffect(() => {
    selectedPostIdRef.current = selectedPost?.id || null;
  }, [selectedPost?.id]);

  useEffect(() => {
    const update = () => {
      const nextReqs = dataService.getMentorRequests();
      const nextDiscs = dataService.getDiscussions();
      setMentorRequests(nextReqs);
      setDiscussions(nextDiscs);

      if (selectedRequestIdRef.current) {
        setSelectedRequest(nextReqs.find(r => r.id === selectedRequestIdRef.current) || null);
      }
      if (selectedPostIdRef.current) {
        const refreshedPost = nextDiscs.find(d => d.id === selectedPostIdRef.current) || null;
        setSelectedPost(refreshedPost);
        setPostReplies(refreshedPost ? dataService.getDiscussionReplies(refreshedPost.id) : []);
      }
    };
    update();
    const unsub = dataService.subscribe(update);
    void dataService.syncUsersFromSupabase();
    void dataService.syncMentorRequestsFromSupabase();
    void dataService.syncMentorRequestRepliesFromSupabase();
    void dataService.syncDiscussionsFromSupabase();
    void dataService.syncDiscussionRepliesFromSupabase();
    return unsub;
  }, []);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    const postParam = searchParams.get('post');
    const reqParam = searchParams.get('request');

    if (tabParam === 'general_moderation' || postParam) {
      setActiveTab('general_moderation');
    } else if (tabParam === 'mentor_requests' || reqParam) {
      setActiveTab('mentor_requests');
    }

    if (postParam && discussions.length > 0) {
      const target = discussions.find(d => d.id === postParam);
      if (target) {
        setSelectedPost(target);
        setPostReplies(dataService.getDiscussionReplies(target.id));
      }
    }

    if (reqParam && mentorRequests.length > 0) {
      const targetReq = mentorRequests.find(r => r.id === reqParam);
      if (targetReq) setSelectedRequest(targetReq);
    }
  }, [searchParams, discussions, mentorRequests]);

  useEffect(() => {
    if (selectedPost) {
      setPostReplies(dataService.getDiscussionReplies(selectedPost.id));
    } else {
      setPostReplies([]);
    }
  }, [selectedPost]);

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mentorReplyText.trim() || !selectedRequest || isSendingMentorReply) return;

    setIsSendingMentorReply(true);
    setActionError(null);
    try {
      const updated = await dataService.addMentorRequestReply({
        request_id: selectedRequest.id,
        content: mentorReplyText.trim(),
        author_id: currentUser?.id,
        author_name: `${currentUser?.full_name} (${role === 'admin' ? 'Faculty Admin' : 'Assigned Mentor'})`,
        author_role: role || 'sub_admin'
      });

      if (updated) {
        setSelectedRequest(updated);
      }
      setMentorReplyText('');
    } catch (err: any) {
      setActionError(err?.message || 'Failed to send faculty response.');
    } finally {
      setIsSendingMentorReply(false);
    }
  };

  const handleSendCommunityReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!communityReplyText.trim() || !selectedPost || isSendingCommunityReply) return;

    setIsSendingCommunityReply(true);
    setActionError(null);
    try {
      await dataService.addDiscussionReply({
        post_id: selectedPost.id,
        content: communityReplyText.trim(),
        author_id: currentUser?.id,
        author_name: currentUser?.full_name || 'Faculty Mentor',
        author_avatar: currentUser?.avatar_url,
        author_role: role || 'sub_admin',
      });
      setCommunityReplyText('');
      setPostReplies(dataService.getDiscussionReplies(selectedPost.id));
    } catch (err: any) {
      setActionError(err?.message || 'Failed to post mentor reply.');
    } finally {
      setIsSendingCommunityReply(false);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!window.confirm('Delete this discussion thread permanently?')) return;
    setActionError(null);
    try {
      await dataService.deleteDiscussionPost(postId);
      if (selectedPost?.id === postId) {
        setSelectedPost(null);
        setPostReplies([]);
      }
    } catch (err: any) {
      setActionError(err?.message || 'Failed to delete discussion.');
    }
  };

  const handleDeleteReply = async (replyId: string) => {
    if (!window.confirm('Delete this reply permanently?')) return;
    setActionError(null);
    try {
      await dataService.deleteDiscussionReply(replyId);
      if (selectedPost) {
        setPostReplies(dataService.getDiscussionReplies(selectedPost.id));
      }
    } catch (err: any) {
      setActionError(err?.message || 'Failed to delete reply.');
    }
  };

  const handleUpdateStatus = async (status: MentorRequest['status']) => {
    if (!selectedRequest) return;
    const updated = await dataService.updateMentorRequestStatus(selectedRequest.id, status);
    if (updated) {
      setSelectedRequest(updated);
    }
  };

  const filteredRequests = mentorRequests.filter(r => {
    if (statusFilter === 'all') return true;
    return r.status === statusFilter;
  });

  return (
    <div className="space-y-6 animate-fadeIn max-w-6xl mx-auto text-slate-900 dark:text-white">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-white/10 pb-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            Discussion & Mentorship Hub
            <span className="text-xs font-bold text-[#176BFF] dark:text-[#00D1FF] px-2.5 py-0.5 rounded-full bg-[#EAF3FF] dark:bg-[#00A8FF]/20 border border-[#00A3FF]/25">
              Faculty Desk
            </span>
          </h1>
          <p className="text-xs text-slate-600 dark:text-[#9BAAC2] mt-0.5">
            Resolve student 1-on-1 technical queries and moderate the campus general community.
          </p>
        </div>

        {/* Tab Toggle */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-[#0B1530] border border-slate-200 dark:border-white/10 rounded-2xl">
          <button
            onClick={() => setActiveTab('mentor_requests')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeTab === 'mentor_requests'
                ? 'bg-white dark:bg-[#15233A] text-[#176BFF] dark:text-[#00D1FF] shadow-sm border border-slate-200 dark:border-white/10'
                : 'text-slate-600 dark:text-[#9BAAC2] hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <UserCheck className="w-4 h-4 text-[#176BFF] dark:text-[#00D1FF]" />
            <span>Mentor Doubts Queue</span>
            {mentorRequests.filter(r => r.status === 'pending').length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                {mentorRequests.filter(r => r.status === 'pending').length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('general_moderation')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeTab === 'general_moderation'
                ? 'bg-white dark:bg-[#15233A] text-[#00A3FF] dark:text-[#00D1FF] shadow-sm border border-slate-200 dark:border-white/10'
                : 'text-slate-600 dark:text-[#9BAAC2] hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <MessageSquare className="w-4 h-4 text-[#00A3FF] dark:text-[#00D1FF]" />
            <span>Community Moderation</span>
          </button>
        </div>
      </div>

      {/* ================= MENTOR REQUESTS QUEUE ================= */}
      {activeTab === 'mentor_requests' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Requests Queue */}
          <div className="lg:col-span-5 space-y-3">
            {/* Filter */}
            <div className="flex items-center gap-2 bg-white dark:bg-[#0B1530] p-3 rounded-2xl border border-slate-200 dark:border-white/10 shadow-xs">
              <Filter className="w-3.5 h-3.5 text-slate-500 dark:text-[#9BAAC2]" />
              <div className="flex gap-1 overflow-x-auto text-xs">
                {['all', 'pending', 'in_progress', 'resolved'].map(status => (
                  <button
                    key={status}
                    onClick={() => setStatusFilter(status)}
                    className={`px-2.5 py-1 rounded-lg font-semibold capitalize text-[11px] transition ${
                      statusFilter === status
                        ? 'bg-[#EAF3FF] dark:bg-[#00A8FF]/20 text-[#176BFF] dark:text-[#00E5FF] border border-[#00A3FF]/30'
                        : 'text-slate-600 dark:text-[#9BAAC2] hover:bg-slate-100 dark:hover:bg-white/5'
                    }`}
                  >
                    {status.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            {/* List */}
            {filteredRequests.map(req => {
              const isSelected = selectedRequest?.id === req.id;
              const statusColors = {
                pending: 'bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300',
                assigned: 'bg-blue-100 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300',
                in_progress: 'bg-[#EAF3FF] dark:bg-[#00A8FF]/20 text-[#176BFF] dark:text-[#00E5FF]',
                resolved: 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
              };

              return (
                <div
                  key={req.id}
                  onClick={() => setSelectedRequest(req)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer bg-white dark:bg-[#0B1530] shadow-xs space-y-2 ${
                    isSelected
                      ? 'border-[#176BFF] dark:border-[#00A3FF] ring-2 ring-[#00A3FF]/20'
                      : 'border-slate-200 dark:border-white/10 hover:border-[#00A3FF]/40'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <User className="w-3 h-3 text-[#176BFF] dark:text-[#00D1FF]" />
                      {req.student_name}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${statusColors[req.status]}`}>
                      {req.status.replace('_', ' ')}
                    </span>
                  </div>

                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                    {req.doubt_title}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-[#9BAAC2] line-clamp-1">
                    {req.course_title}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Right Column: Inquiry Resolution Studio */}
          <div className="lg:col-span-7">
            {selectedRequest ? (
              <div className="bg-white dark:bg-[#0B1530] rounded-3xl border border-slate-200 dark:border-white/10 p-6 shadow-sm space-y-5">
                {/* Header & Status Actions */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-white/10">
                  <div>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#EAF3FF] dark:bg-[#00A8FF]/20 text-[#176BFF] dark:text-[#00E5FF]">
                      {selectedRequest.course_title}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1.5">
                      {selectedRequest.doubt_title}
                    </h3>
                    <div className="text-xs text-slate-600 dark:text-[#9BAAC2] mt-0.5">
                      Submitted by: <strong className="text-slate-900 dark:text-white">{selectedRequest.student_name}</strong> ({selectedRequest.student_email})
                    </div>
                  </div>

                  {/* Status Controller */}
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleUpdateStatus('in_progress')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                        selectedRequest.status === 'in_progress'
                          ? 'bg-[#176BFF] text-white shadow-sm'
                          : 'bg-slate-100 dark:bg-[#15233A] text-slate-600 dark:text-[#9BAAC2] hover:bg-[#EAF3FF]'
                      }`}
                    >
                      In Progress
                    </button>
                    <button
                      onClick={() => handleUpdateStatus('resolved')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                        selectedRequest.status === 'resolved'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-slate-100 dark:bg-[#15233A] text-slate-600 dark:text-[#9BAAC2] hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                      }`}
                    >
                      Resolve
                    </button>
                  </div>
                </div>

                {/* Question Details */}
                <div className="space-y-2">
                  <h5 className="text-xs font-bold text-slate-600 dark:text-[#9BAAC2] uppercase tracking-wider">
                    Student Query Details
                  </h5>
                  <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed bg-slate-50 dark:bg-[#101A2D] p-4 rounded-2xl border border-slate-200 dark:border-white/10">
                    {selectedRequest.doubt_description}
                  </p>
                  {selectedRequest.code_snippet && (
                    <pre className="p-4 rounded-2xl bg-[#0A101D] text-emerald-400 text-[11px] font-mono overflow-x-auto border border-white/10">
                      <code>{selectedRequest.code_snippet}</code>
                    </pre>
                  )}
                </div>

                {/* Conversation Thread */}
                <div className="space-y-3 pt-2">
                  <h5 className="text-xs font-bold text-slate-600 dark:text-[#9BAAC2] uppercase tracking-wider">
                    Responses & Faculty Notes
                  </h5>
                  {selectedRequest.replies.map(r => (
                    <div
                      key={r.id}
                      className={`p-3.5 rounded-2xl border text-xs space-y-1 ${
                        r.author_role === 'student'
                          ? 'bg-white dark:bg-[#101A2D] border-slate-200 dark:border-white/10'
                          : 'bg-[#EAF3FF]/80 dark:bg-[#15233A] border-[#00A3FF]/25'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 dark:text-white">{r.author_name}</span>
                        <span className="text-[10px] text-slate-500 dark:text-[#9BAAC2]">{new Date(r.created_at).toLocaleString()}</span>
                      </div>
                      <p className="text-slate-800 dark:text-slate-200 leading-relaxed">{r.content}</p>
                    </div>
                  ))}
                </div>

                {/* Reply Form */}
                <form onSubmit={handleSendReply} className="space-y-3 pt-2 border-t border-slate-200 dark:border-white/10">
                  <textarea
                    rows={3}
                    required
                    value={mentorReplyText}
                    onChange={(e) => setMentorReplyText(e.target.value)}
                    placeholder="Provide advice, guidance, code fix or meeting slot..."
                    className="w-full px-4 py-3 rounded-2xl bg-slate-50 dark:bg-[#101A2D] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-hidden focus:border-[#176BFF]"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#176BFF] to-[#00A3FF] hover:from-[#1358d4] hover:to-[#008fdb] text-white text-xs font-bold shadow-md shadow-[#00A3FF]/20 flex items-center gap-2 transition"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Post Faculty Response</span>
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="bg-white dark:bg-[#0B1530] rounded-3xl border border-slate-200 dark:border-white/10 p-12 text-center text-xs text-slate-500 dark:text-[#9BAAC2] shadow-xs">
                <UserCheck className="w-12 h-12 text-[#00A3FF] mx-auto mb-3 opacity-40" />
                Select any doubt from the left queue to review and guide the student.
              </div>
            )}
          </div>
        </div>
      )}

      {actionError && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-300 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button type="button" onClick={() => setActionError(null)} className="text-[11px] font-bold underline">
            Dismiss
          </button>
        </div>
      )}

      {/* ================= COMMUNITY MODERATION ================= */}
      {activeTab === 'general_moderation' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Community Posts */}
          <div className="lg:col-span-7 bg-white dark:bg-[#0B1530] rounded-3xl border border-slate-200 dark:border-white/10 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Campus General Discussions</h3>
                <p className="text-xs text-slate-600 dark:text-[#9BAAC2]">Review public posts, reply as Mentor, or moderate threads.</p>
              </div>
              <span className="text-xs text-[#176BFF] dark:text-[#00D1FF] font-mono font-bold bg-[#EAF3FF] dark:bg-[#00A8FF]/20 px-3 py-1 rounded-full">
                {discussions.length} Active Posts
              </span>
            </div>

            {discussions.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 dark:text-[#9BAAC2]">
                No discussions created yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-white/10">
                {discussions.map(post => {
                  const isSelected = selectedPost?.id === post.id;
                  return (
                    <div
                      key={post.id}
                      onClick={() => setSelectedPost(post)}
                      className={`py-4 px-3 -mx-3 rounded-2xl flex items-start justify-between gap-4 cursor-pointer transition ${
                        isSelected ? 'bg-[#EAF3FF]/60 dark:bg-[#15233A] ring-1 ring-[#00A3FF]/40' : 'hover:bg-slate-50 dark:hover:bg-white/5'
                      }`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">{post.author_name}</span>
                          {post.author_role !== 'student' && (
                            <span className="text-[9px] bg-[#176BFF] text-white dark:bg-[#00A8FF]/25 dark:text-[#00E5FF] px-1.5 py-0.5 rounded font-bold uppercase">
                              MENTOR
                            </span>
                          )}
                          <span className="text-[10px] text-slate-500 dark:text-[#9BAAC2]">• {new Date(post.created_at).toLocaleDateString()}</span>
                          <span className="text-[9px] uppercase font-bold tracking-wider px-2 py-0.2 rounded-full bg-slate-100 dark:bg-[#15233A] text-[#176BFF] dark:text-[#00D1FF] border border-slate-200 dark:border-white/10">
                            {post.category}
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white">{post.title}</h4>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">{post.content}</p>
                      </div>

                      <div className="flex flex-col items-end gap-2 shrink-0 text-xs text-slate-500 dark:text-[#9BAAC2]">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1"><ThumbsUp className="w-3 h-3" /> {post.likes_count}</span>
                          <span className="inline-flex items-center gap-1 text-[#00A3FF] font-semibold"><MessageCircle className="w-3 h-3" /> {post.replies_count}</span>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDeletePost(post.id);
                          }}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition"
                          title="Delete post"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: Selected Discussion Thread & Mentor Reply */}
          <div className="lg:col-span-5">
            {selectedPost ? (
              <div className="bg-white dark:bg-[#0B1530] rounded-3xl border border-slate-200 dark:border-white/10 p-5 shadow-sm space-y-4 sticky top-24">
                <div className="border-b border-slate-200 dark:border-white/10 pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#EAF3FF] dark:bg-[#00A8FF]/20 text-[#176BFF] dark:text-[#00E5FF] font-mono">
                      {selectedPost.category}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-[#9BAAC2]">
                      {selectedPost.replies_count} Replies • {selectedPost.likes_count} Likes
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white mt-2">{selectedPost.title}</h3>
                  <p className="text-xs text-slate-700 dark:text-slate-300 mt-1.5 leading-relaxed">{selectedPost.content}</p>
                </div>

                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {postReplies.length === 0 ? (
                    <div className="text-center py-6 text-xs text-slate-500 dark:text-[#9BAAC2]">
                      No replies yet. Respond below as a Mentor!
                    </div>
                  ) : (
                    postReplies.map(reply => {
                      const isMentor = reply.author_role === 'admin' || reply.author_role === 'sub_admin';
                      return (
                        <div
                          key={reply.id}
                          className={`p-3 rounded-2xl border text-xs space-y-1.5 ${
                            isMentor
                              ? 'bg-[#EAF3FF]/70 dark:bg-[#15233A] border-[#00A3FF]/30'
                              : 'bg-slate-50 dark:bg-[#101A2D] border-slate-200 dark:border-white/10'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900 dark:text-white text-[11px] flex items-center gap-1.5">
                              {reply.author_name}
                              {isMentor && (
                                <span className="text-[9px] bg-[#176BFF] text-white dark:bg-[#00A8FF]/25 dark:text-[#00E5FF] px-1.5 py-0.5 rounded font-bold uppercase">
                                  MENTOR
                                </span>
                              )}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] text-slate-500 dark:text-[#9BAAC2]">
                                {new Date(reply.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleDeleteReply(reply.id)}
                                className="text-slate-400 hover:text-rose-500 transition"
                                title="Delete reply"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                          <p className="text-slate-700 dark:text-slate-300 leading-relaxed text-[11px] whitespace-pre-wrap">{reply.content}</p>
                        </div>
                      );
                    })
                  )}
                </div>

                <form onSubmit={handleSendCommunityReply} className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-white/10">
                  <textarea
                    rows={2}
                    value={communityReplyText}
                    onChange={(e) => setCommunityReplyText(e.target.value)}
                    disabled={isSendingCommunityReply}
                    placeholder="Post a Mentor response visible to all students..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#101A2D] border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-hidden focus:border-[#176BFF] disabled:opacity-60"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={isSendingCommunityReply || !communityReplyText.trim()}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#176BFF] to-[#00A3FF] hover:from-[#1358d4] hover:to-[#008fdb] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isSendingCommunityReply ? 'Posting...' : 'Post Mentor Reply'}</span>
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="bg-white dark:bg-[#0B1530] rounded-3xl border border-slate-200 dark:border-white/10 p-10 text-center text-xs text-slate-500 dark:text-[#9BAAC2] shadow-xs">
                <MessageSquare className="w-10 h-10 text-[#00A3FF] mx-auto mb-2 opacity-40" />
                Select any discussion on the left to read replies and post a Mentor response.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
