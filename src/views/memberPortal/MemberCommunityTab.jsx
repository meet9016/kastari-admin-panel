'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Calendar, MapPin, Plus, ThumbsUp, Send, CheckCircle2, X, Users, Eye, Newspaper, Clock, Lock, BarChart2, Trophy, MessageSquare, BookOpen, Award, Cake, Heart, AlertCircle, User } from 'lucide-react'
import api, { assetUrl, formatDate } from '../../lib/api'
import { MEMBER_PORTAL_ENDPOINTS } from '../../utils/endpoints'
import { toast } from '../../lib/toast'
import Modal from '../../components/Modal'
import Button from '../../components/common/Button'
import SearchInput from '../../components/common/SearchInput'
import ImagePreviewModal from '../../components/common/ImagePreviewModal'
import { logoImg } from '../../assets/kshatriya'

const inputCls = 'w-full px-3.5 py-2.5 rounded-xl border border-border bg-input-bg text-sm text-text placeholder:text-text-secondary/60 outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15 transition-all'
const inputErrCls = 'w-full px-3.5 py-2.5 rounded-xl border border-red-500 bg-red-500/5 text-sm text-text placeholder:text-text-secondary/60 outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/15 transition-all'
const labelCls = 'block text-xs font-semibold text-text-secondary mb-1.5'

const POST_TYPES = [
  { value: 'discussion', label: 'Discussion', icon: MessageSquare, desc: 'Start a community topic' },
  { value: 'blog', label: 'Blog', icon: BookOpen, desc: 'Share an article or story' },
  { value: 'achievement', label: 'Achievement', icon: Award, desc: 'Celebrate a milestone' },
  { value: 'birthday_wish', label: 'Birthday Wish', icon: Cake, desc: 'Wish a member happy birthday' },
  { value: 'anniversary_wish', label: 'Anniversary Wish', icon: Heart, desc: 'Send anniversary greetings' }
]

const POST_PLACEHOLDERS = {
  discussion: {
    title: 'e.g. Ideas for upcoming Samaj cultural program',
    member: 'Mention a member (optional)',
    content: 'Share your thoughts, questions, or suggestions with the community...'
  },
  blog: {
    title: 'e.g. Preserving our community traditions for youth',
    member: 'Co-author or dedicated member (optional)',
    content: 'Write your blog post or story here...'
  },
  achievement: {
    title: 'e.g. Secured 1st rank in Board Exams',
    member: 'Achiever name (optional)',
    content: 'Describe the achievement, award, or proud moment...'
  },
  birthday_wish: {
    title: 'e.g. Happy Birthday Rajeshbhai!',
    member: 'Enter birthday member full name',
    content: 'Write your warm birthday wishes and blessings...'
  },
  anniversary_wish: {
    title: 'e.g. Happy Wedding Anniversary!',
    member: 'Enter couple / member name',
    content: 'Write your heartfelt anniversary wishes...'
  }
}

const INITIAL_POST_FORM = { post_type: 'discussion', title: '', content: '', target_member_name: '' }

const formatDateTime = (val) => {
  if (!val) return ''
  const d = new Date(val)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  })
}

export default function MemberCommunityTab({ section = 'news' }) {
  const [data, setData] = useState({ newsEvents: [], posts: [], polls: [], notifications: [], albums: [], myRequests: [] })
  const [loading, setLoading] = useState(false)
  const [inviteModal, setInviteModal] = useState(null)
  const [selectedNews, setSelectedNews] = useState(null)
  const [newsCategory, setNewsCategory] = useState('All')
  const [newsSearch, setNewsSearch] = useState('')
  const [previewImg, setPreviewImg] = useState({ url: '', title: '' })
  const [pollFilter, setPollFilter] = useState('all')
  const [nowTs, setNowTs] = useState(() => Date.now())

  const newsCategories = useMemo(() => {
    const cats = new Set(['All'])
    ;(data.newsEvents || []).forEach((ev) => {
      if (ev.category) cats.add(ev.category)
    })
    return Array.from(cats)
  }, [data.newsEvents])

  const filteredNews = useMemo(() => {
    const q = newsSearch.trim().toLowerCase()
    return (data.newsEvents || []).filter((ev) => {
      const catOk = newsCategory === 'All' || ev.category === newsCategory
      const searchOk = !q || [ev.title, ev.description, ev.location, ev.category].some((f) => String(f || '').toLowerCase().includes(q))
      return catOk && searchOk
    })
  }, [data.newsEvents, newsCategory, newsSearch])

  const [postModal, setPostModal] = useState(false)
  const [postForm, setPostForm] = useState(INITIAL_POST_FORM)
  const [postErrors, setPostErrors] = useState({})
  const [postSubmitting, setPostSubmitting] = useState(false)
  const [commentText, setCommentText] = useState({})

  const [helpModal, setHelpModal] = useState(false)
  const [reqForm, setReqForm] = useState({ request_type: 'Blood Donation', priority: 'High', subject: '', description: '', phone: '' })

  const fetchCommunity = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true)
      const res = await api.get(MEMBER_PORTAL_ENDPOINTS.COMMUNITY, silent ? { silent: true } : undefined)
      setData(res.data?.data || { newsEvents: [], posts: [], polls: [], notifications: [], albums: [], myRequests: [] })
    } catch (_) {
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchCommunity()
  }, [fetchCommunity])

  // Auto-refresh polls every 15s for newly started polls, and tick clock every 1s so expired polls disable instantly
  useEffect(() => {
    if (section !== 'polls') return undefined
    const clockTimer = setInterval(() => setNowTs(Date.now()), 1000)
    const fetchTimer = setInterval(() => {
      fetchCommunity(true)
    }, 15000)
    return () => {
      clearInterval(clockTimer)
      clearInterval(fetchTimer)
    }
  }, [section, fetchCommunity])

  const handleRsvp = async (ev, status = 'going') => {
    try {
      const res = await api.post(MEMBER_PORTAL_ENDPOINTS.EVENT_RSVP, {
        event_id: ev.id, event_title: ev.title, status, guests_count: 1
      }, { headers: { 'Content-Type': 'application/json' } })
      toast.success(res.data?.message || 'RSVP updated!')
      fetchCommunity()
    } catch (_) {}
  }

  const closePostModal = () => {
    setPostModal(false)
    setPostForm(INITIAL_POST_FORM)
    setPostErrors({})
  }

  const updatePostField = (field, value) => {
    setPostForm((prev) => ({ ...prev, [field]: value }))
    setPostErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const validatePostForm = (form) => {
    const errs = {}
    const isWish = form.post_type === 'birthday_wish' || form.post_type === 'anniversary_wish'

    if (!form.post_type || !POST_TYPES.some((t) => t.value === form.post_type)) {
      errs.post_type = 'Please select a post type.'
    }

    const title = String(form.title || '').trim()
    if (!title) {
      errs.title = 'Title is required.'
    } else if (title.length < 3) {
      errs.title = 'Title must be at least 3 characters.'
    } else if (title.length > 120) {
      errs.title = 'Title cannot exceed 120 characters.'
    }

    const memberName = String(form.target_member_name || '').trim()
    if (isWish && !memberName) {
      errs.target_member_name = 'Member name is required for wishes.'
    } else if (memberName && memberName.length < 2) {
      errs.target_member_name = 'Member name must be at least 2 characters.'
    }

    const content = String(form.content || '').trim()
    if (!content) {
      errs.content = 'Message is required.'
    } else if (content.length < 5) {
      errs.content = 'Message must be at least 5 characters.'
    } else if (content.length > 1000) {
      errs.content = 'Message cannot exceed 1000 characters.'
    }

    return errs
  }

  const handleCreatePost = async (e) => {
    e.preventDefault()
    const errs = validatePostForm(postForm)
    if (Object.keys(errs).length > 0) {
      setPostErrors(errs)
      return
    }
    try {
      setPostSubmitting(true)
      const payload = {
        post_type: postForm.post_type,
        title: postForm.title.trim(),
        target_member_name: postForm.target_member_name.trim(),
        content: postForm.content.trim()
      }
      await api.post(MEMBER_PORTAL_ENDPOINTS.POSTS, payload, { headers: { 'Content-Type': 'application/json' } })
      toast.success('Published successfully!')
      closePostModal()
      fetchCommunity()
    } catch (_) {
    } finally {
      setPostSubmitting(false)
    }
  }

  const handleLike = async (id) => {
    try {
      await api.post(MEMBER_PORTAL_ENDPOINTS.POST_LIKE(id))
      fetchCommunity()
    } catch (_) {}
  }

  const handleComment = async (id) => {
    const text = (commentText[id] || '').trim()
    if (!text) return
    try {
      await api.post(MEMBER_PORTAL_ENDPOINTS.POST_COMMENT(id), { text }, { headers: { 'Content-Type': 'application/json' } })
      setCommentText((p) => ({ ...p, [id]: '' }))
      fetchCommunity()
    } catch (_) {}
  }

  const handleVote = async (poll, optionId) => {
    const pollId = typeof poll === 'string' ? poll : poll?.id
    if (poll && poll.end_at && new Date(poll.end_at).getTime() <= Date.now()) {
      toast.error('This poll has ended and is no longer accepting votes.')
      fetchCommunity()
      return
    }
    try {
      await api.post(MEMBER_PORTAL_ENDPOINTS.POLL_VOTE(pollId), { option_id: optionId }, { headers: { 'Content-Type': 'application/json' } })
      toast.success('Vote recorded!')
      fetchCommunity()
    } catch (_) {
      fetchCommunity()
    }
  }

  const handleSubmitRequest = async (e) => {
    e.preventDefault()
    if (!reqForm.subject.trim()) return toast.error('Subject is required')
    try {
      await api.post(MEMBER_PORTAL_ENDPOINTS.REQUESTS, reqForm, { headers: { 'Content-Type': 'application/json' } })
      toast.success('Request submitted!')
      setHelpModal(false)
      setReqForm({ request_type: 'Blood Donation', priority: 'High', subject: '', description: '', phone: '' })
      fetchCommunity()
    } catch (_) {}
  }

  if (section === 'posts') {
    const isWishType = postForm.post_type === 'birthday_wish' || postForm.post_type === 'anniversary_wish'
    const placeholders = POST_PLACEHOLDERS[postForm.post_type] || POST_PLACEHOLDERS.discussion

    return (
      <div className="space-y-5 animate-slide-up">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-text tracking-tight">My Posts &amp; Wishes</h2>
            <p className="text-sm text-text-secondary mt-0.5">Only blogs, discussions, achievements, and wishes posted by you.</p>
          </div>
          <Button onClick={() => { setPostErrors({}); setPostModal(true) }} icon={<Plus className="w-4 h-4" />}>New Post</Button>
        </div>

        <div className="space-y-4">
          {data.posts?.length === 0 ? (
            <div className="bg-surface border border-border rounded-2xl p-10 text-center text-sm text-text-secondary">No posts yet. Click &quot;New Post&quot; to share!</div>
          ) : data.posts.map((post) => (
            <div key={post.id} className="bg-surface border border-border rounded-2xl p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-semibold capitalize">{String(post.post_type).replace('_', ' ')}</span>
                <span className="text-text-secondary">{post.author_name} • {formatDate(post.createdAt)}</span>
              </div>
              <h4 className="font-bold text-text text-base">{post.title}</h4>
              {post.target_member_name && (
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-primary bg-primary/5 border border-primary/15 px-2.5 py-1 rounded-lg">
                  <User className="w-3.5 h-3.5" /> {post.target_member_name}
                </p>
              )}
              {post.content && <p className="text-sm text-text-secondary whitespace-pre-line">{post.content}</p>}
              <button type="button" onClick={() => handleLike(post.id)} className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold border cursor-pointer ${post.liked_by_me ? 'bg-primary/10 border-primary text-primary' : 'border-border text-text-secondary'}`}>
                <ThumbsUp className="w-3.5 h-3.5" /> {post.likes_count || 0}
              </button>
              <div className="pt-3 border-t border-border space-y-2">
                {(post.comments || []).map((c, idx) => (
                  <div key={idx} className="text-xs bg-surface-secondary/50 rounded-xl px-3 py-2 text-text">
                    <strong>{c.user_name}:</strong> {c.text}
                  </div>
                ))}
                <div className="flex gap-2">
                  <input className={inputCls} placeholder="Write a comment..." value={commentText[post.id] || ''} onChange={(e) => setCommentText((p) => ({ ...p, [post.id]: e.target.value }))} />
                  <Button size="sm" onClick={() => handleComment(post.id)} icon={<Send className="w-3.5 h-3.5" />}>Send</Button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <Modal isOpen={postModal} onClose={closePostModal} title="Create New Post / Wish" maxWidth="max-w-xl">
          <form onSubmit={handleCreatePost} noValidate className="space-y-5">
            {/* Post Type Selector */}
            <div>
              <label className={labelCls}>
                Post Type <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {POST_TYPES.map((type) => {
                  const Icon = type.icon
                  const isActive = postForm.post_type === type.value
                  return (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() => {
                        updatePostField('post_type', type.value)
                        if (type.value !== 'birthday_wish' && type.value !== 'anniversary_wish') {
                          setPostErrors((prev) => {
                            if (!prev.target_member_name) return prev
                            const next = { ...prev }
                            delete next.target_member_name
                            return next
                          })
                        }
                      }}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isActive
                          ? 'bg-primary/10 border-primary text-primary ring-2 ring-primary/15 shadow-xs'
                          : 'bg-input-bg border-border text-text hover:border-primary/40 hover:bg-surface-secondary/50'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                          isActive ? 'bg-primary text-white' : 'bg-surface-secondary text-text-secondary'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        <span className={`block text-xs font-bold truncate ${isActive ? 'text-primary' : 'text-text'}`}>
                          {type.label}
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
              {postErrors.post_type && (
                <p className="mt-1.5 text-xs text-red-500 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {postErrors.post_type}
                </p>
              )}
            </div>

            {/* Title */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor="post-title" className="text-xs font-semibold text-text-secondary">
                  Title <span className="text-red-500">*</span>
                </label>
                <span className={`text-[11px] tabular-nums ${postForm.title.length > 120 ? 'text-red-500 font-semibold' : 'text-text-secondary/70'}`}>
                  {postForm.title.length}/120
                </span>
              </div>
              <input
                id="post-title"
                type="text"
                maxLength={120}
                placeholder={placeholders.title}
                className={postErrors.title ? inputErrCls : inputCls}
                value={postForm.title}
                onChange={(e) => updatePostField('title', e.target.value)}
                aria-invalid={Boolean(postErrors.title)}
              />
              {postErrors.title && (
                <p className="mt-1.5 text-xs text-red-500 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {postErrors.title}
                </p>
              )}
            </div>

            {/* Member Name */}
            <div>
              <label htmlFor="post-member-name" className={labelCls}>
                Member Name{' '}
                {isWishType ? (
                  <span className="text-red-500">*</span>
                ) : (
                  <span className="font-normal text-text-secondary/70">(Optional)</span>
                )}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-text-secondary/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="post-member-name"
                  type="text"
                  maxLength={100}
                  placeholder={placeholders.member}
                  className={`${postErrors.target_member_name ? inputErrCls : inputCls} pl-10`}
                  value={postForm.target_member_name}
                  onChange={(e) => updatePostField('target_member_name', e.target.value)}
                  aria-invalid={Boolean(postErrors.target_member_name)}
                />
              </div>
              {postErrors.target_member_name && (
                <p className="mt-1.5 text-xs text-red-500 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {postErrors.target_member_name}
                </p>
              )}
            </div>

            {/* Message */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor="post-message" className="text-xs font-semibold text-text-secondary">
                  Message <span className="text-red-500">*</span>
                </label>
                <span className={`text-[11px] tabular-nums ${postForm.content.length > 1000 ? 'text-red-500 font-semibold' : 'text-text-secondary/70'}`}>
                  {postForm.content.length}/1000
                </span>
              </div>
              <textarea
                id="post-message"
                rows={4}
                maxLength={1000}
                placeholder={placeholders.content}
                className={`${postErrors.content ? inputErrCls : inputCls} resize-y min-h-[108px]`}
                value={postForm.content}
                onChange={(e) => updatePostField('content', e.target.value)}
                aria-invalid={Boolean(postErrors.content)}
              />
              {postErrors.content && (
                <p className="mt-1.5 text-xs text-red-500 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {postErrors.content}
                </p>
              )}
            </div>

            {/* Footer */}
            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-border">
              <p className="text-[11px] text-text-secondary">
                <span className="text-red-500 font-bold">*</span> Compulsory fields
              </p>
              <div className="flex items-center justify-end gap-2.5">
                <Button type="button" variant="outline" onClick={closePostModal} disabled={postSubmitting}>
                  Cancel
                </Button>
                <Button type="submit" disabled={postSubmitting} icon={<Send className="w-4 h-4" />}>
                  {postSubmitting ? 'Publishing...' : 'Publish Post'}
                </Button>
              </div>
            </div>
          </form>
        </Modal>
      </div>
    )
  }

  if (section === 'polls') {
    const pollsWithState = (data.polls || []).map((poll) => {
      const endMs = poll.end_at ? new Date(poll.end_at).getTime() : null
      const isExpired = Boolean(poll.is_expired || Number(poll.status ?? 1) === 0 || (endMs && endMs <= nowTs))
      const maxVotes = Math.max(0, ...(poll.options || []).map((o) => Number(o.votes_count || 0)))
      return { ...poll, _isExpired: isExpired, _maxVotes: maxVotes }
    })
    const liveCount = pollsWithState.filter((p) => !p._isExpired).length
    const endedCount = pollsWithState.filter((p) => p._isExpired).length
    const visiblePolls = pollsWithState.filter((p) => {
      if (pollFilter === 'live') return !p._isExpired
      if (pollFilter === 'ended') return p._isExpired
      return true
    })

    return (
      <div className="space-y-5 animate-slide-up">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-text tracking-tight">Community Polls</h2>
            <p className="text-sm text-text-secondary mt-0.5">
              Cast your vote on live polls or view final results of completed polls.
            </p>
          </div>

          {pollsWithState.length > 0 && (
            <div className="inline-flex items-center gap-1 bg-surface-secondary/70 border border-border rounded-xl p-1 self-start sm:self-auto">
              {[
                { key: 'all', label: `All (${pollsWithState.length})` },
                { key: 'live', label: `Live (${liveCount})` },
                { key: 'ended', label: `Ended (${endedCount})` }
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setPollFilter(tab.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    pollFilter === tab.key
                      ? 'bg-primary text-white shadow-xs'
                      : 'text-text-secondary hover:text-text'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {visiblePolls.length === 0 ? (
            <div className="col-span-full bg-surface border border-dashed border-border rounded-2xl p-12 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary mx-auto flex items-center justify-center">
                <BarChart2 className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-text">
                {pollFilter === 'live'
                  ? 'No live polls right now'
                  : pollFilter === 'ended'
                    ? 'No ended polls yet'
                    : 'No polls available yet'}
              </p>
              <p className="text-xs text-text-secondary">
                Check back soon when the Samaj Admin publishes a new poll.
              </p>
            </div>
          ) : visiblePolls.map((poll) => {
            const isExpired = poll._isExpired
            const hasVoted = (poll.options || []).some((o) => o.voted_by_me)

            return (
              <div
                key={poll.id}
                className={`rounded-2xl border p-5 sm:p-6 shadow-sm transition-all flex flex-col gap-4 ${
                  isExpired
                    ? 'bg-slate-50/80 dark:bg-surface/60 border-border/80'
                    : 'bg-surface border-border hover:border-primary/35 hover:shadow-md'
                }`}
              >
                {/* Top Status + Votes Row */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    {isExpired ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 text-[11px] font-bold">
                        <Lock className="w-3 h-3" />
                        Voting Closed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 text-[11px] font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Live Poll
                      </span>
                    )}
                    {hasVoted && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-[11px] font-bold">
                        <CheckCircle2 className="w-3 h-3" />
                        Voted
                      </span>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-text-secondary tabular-nums">
                    <Users className="w-3.5 h-3.5 text-primary/80" />
                    {poll.total_votes} vote{poll.total_votes === 1 ? '' : 's'}
                  </span>
                </div>

                {/* Question & Description */}
                <div className="space-y-1.5">
                  <h3 className={`font-bold text-base sm:text-lg leading-snug ${isExpired ? 'text-text/80' : 'text-text'}`}>
                    {poll.question}
                  </h3>
                  {poll.description ? (
                    <p className="text-xs sm:text-[13px] text-text-secondary leading-relaxed">
                      {poll.description}
                    </p>
                  ) : null}
                </div>

                {/* Options */}
                <div className="space-y-2.5 flex-1">
                  {poll.options.map((o) => {
                    const pct = poll.total_votes > 0 ? Math.round((o.votes_count / poll.total_votes) * 100) : 0
                    const isWinner = isExpired && poll.total_votes > 0 && Number(o.votes_count || 0) === poll._maxVotes

                    return (
                      <button
                        key={o.id}
                        type="button"
                        disabled={isExpired}
                        onClick={() => handleVote(poll, o.id)}
                        className={`relative w-full text-left rounded-xl border overflow-hidden transition-all ${
                          isExpired
                            ? isWinner
                              ? 'border-emerald-500/35 bg-emerald-50/60 dark:bg-emerald-500/5 cursor-not-allowed'
                              : 'border-border/80 bg-white/70 dark:bg-surface-secondary/30 opacity-80 cursor-not-allowed'
                            : o.voted_by_me
                              ? 'border-primary bg-primary/5 ring-1 ring-primary/20 cursor-pointer'
                              : 'border-border bg-card hover:border-primary/50 hover:bg-surface-secondary/40 cursor-pointer'
                        }`}
                      >
                        {/* Background Progress Fill */}
                        <div
                          className={`absolute inset-y-0 left-0 transition-all duration-500 ${
                            isExpired
                              ? isWinner
                                ? 'bg-emerald-500/15'
                                : 'bg-slate-400/15'
                              : o.voted_by_me
                                ? 'bg-primary/15'
                                : 'bg-primary/8'
                          }`}
                          style={{ width: `${pct}%` }}
                        />

                        <div className="relative z-10 px-3.5 py-3 flex items-center justify-between gap-3 text-xs sm:text-[13px]">
                          <div className="flex items-center gap-2 min-w-0">
                            {isWinner ? (
                              <Trophy className="w-4 h-4 text-emerald-600 shrink-0" />
                            ) : o.voted_by_me ? (
                              <CheckCircle2 className={`w-4 h-4 shrink-0 ${isExpired ? 'text-text-secondary' : 'text-primary'}`} />
                            ) : (
                              <span
                                className={`w-4 h-4 rounded-full border shrink-0 ${
                                  isExpired ? 'border-slate-300' : 'border-border'
                                }`}
                              />
                            )}
                            <span
                              className={`truncate ${
                                isWinner
                                  ? 'font-bold text-emerald-800 dark:text-emerald-300'
                                  : o.voted_by_me
                                    ? 'font-bold text-primary'
                                    : isExpired
                                      ? 'font-medium text-text-secondary'
                                      : 'font-semibold text-text'
                              }`}
                            >
                              {o.text}
                            </span>
                            {isWinner && (
                              <span className="px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold shrink-0">
                                Leading
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                            <span className={`font-bold ${isWinner ? 'text-emerald-700 dark:text-emerald-300' : isExpired ? 'text-text-secondary' : 'text-text'}`}>
                              {pct}%
                            </span>
                            <span className="text-[11px] text-text-secondary">
                              ({o.votes_count})
                            </span>
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>

                {/* Card Footer: Creator & Schedule */}
                <div className="pt-3 border-t border-border/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-text-secondary">
                  <span>
                    By <strong className="font-semibold text-text/80">{poll.created_by_name || 'Admin'}</strong>
                    {poll.createdAt ? ` • ${formatDate(poll.createdAt)}` : ''}
                  </span>
                  {poll.end_at ? (
                    <span
                      className={`inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-full border ${
                        isExpired
                          ? 'bg-rose-500/10 text-rose-600 border-rose-500/20'
                          : 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20'
                      }`}
                    >
                      <Clock className="w-3 h-3 shrink-0" />
                      {isExpired ? 'Ended:' : 'Ends:'} {formatDateTime(poll.end_at)}
                    </span>
                  ) : null}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  if (section === 'albums') {
    return (
      <div className="space-y-5 animate-slide-up">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">Photo &amp; Video Albums</h2>
          <p className="text-sm text-text-secondary mt-0.5">Browse community event photos and activity galleries.</p>
        </div>
        {data.albums?.length === 0 ? (
          <div className="bg-surface border border-border rounded-2xl p-10 text-center text-sm text-text-secondary">No albums published yet.</div>
        ) : data.albums.map((album) => (
          <div key={album.slug} className="bg-surface border border-border rounded-2xl p-5 shadow-sm space-y-3">
            <h4 className="font-bold text-text">{album.title}</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(album.items || []).slice(0, 8).map((it, idx) => (
                <div key={idx} className="rounded-xl overflow-hidden border border-border bg-surface-secondary/30">
                  {it.image && <img src={assetUrl(it.image)} alt={it.title || 'Album'} className="w-full h-32 object-cover" />}
                  {it.title && <p className="p-2 text-xs font-medium text-text truncate">{it.title}</p>}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (section === 'notifications') {
    return (
      <div className="space-y-5 animate-slide-up">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">Notifications</h2>
          <p className="text-sm text-text-secondary mt-0.5">Important announcements and reminders from the committee.</p>
        </div>
        <div className="space-y-3">
          {data.notifications?.length === 0 ? (
            <div className="bg-surface border border-border rounded-2xl p-10 text-center text-sm text-text-secondary">No notifications yet.</div>
          ) : data.notifications.map((n) => (
            <div key={n.id} className="bg-surface border border-border rounded-2xl p-4 shadow-sm space-y-1">
              <div className="flex justify-between text-xs"><span className="font-semibold text-primary">{n.category}</span><span className="text-text-secondary">{formatDate(n.sent_at)}</span></div>
              <p className="font-bold text-text text-sm">{n.title}</p>
              <p className="text-xs text-text-secondary">{n.message}</p>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (section === 'help') {
    return (
      <div className="space-y-5 animate-slide-up">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-text tracking-tight">Help, Blood Requests &amp; Feedback</h2>
            <p className="text-sm text-text-secondary mt-0.5">Submit urgent blood donation requests, help inquiries, or feedback.</p>
          </div>
          <Button onClick={() => setHelpModal(true)} icon={<Plus className="w-4 h-4" />}>New Request</Button>
        </div>

        <div className="space-y-3">
          {data.myRequests?.length === 0 ? (
            <div className="bg-surface border border-border rounded-2xl p-10 text-center text-sm text-text-secondary">No submitted requests yet.</div>
          ) : data.myRequests.map((r) => (
            <div key={r.id} className="bg-surface border border-border rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3 text-xs">
              <div>
                <p className="font-bold text-text text-sm">{r.request_code} — {r.subject}</p>
                <p className="text-text-secondary mt-0.5">{r.request_type} • Priority: {r.priority}{r.admin_remarks ? ` • Admin: ${r.admin_remarks}` : ''}</p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-surface-secondary text-text font-semibold capitalize shrink-0">{String(r.status).replace('_', ' ')}</span>
            </div>
          ))}
        </div>

        <Modal isOpen={helpModal} onClose={() => setHelpModal(false)} title="Submit Help / Blood Request / Feedback" maxWidth="max-w-lg">
          <form onSubmit={handleSubmitRequest} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Request Type</label>
                <select className={inputCls} value={reqForm.request_type} onChange={(e) => setReqForm((p) => ({ ...p, request_type: e.target.value }))}>
                  <option value="Blood Donation">Blood Donation</option><option value="Medical">Medical Help</option>
                  <option value="Education">Education Support</option><option value="Help">General Help</option>
                  <option value="Suggestion">Feedback / Suggestion</option><option value="Complaint">Complaint</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Priority</label>
                <select className={inputCls} value={reqForm.priority} onChange={(e) => setReqForm((p) => ({ ...p, priority: e.target.value }))}>
                  <option value="Urgent">Urgent</option><option value="High">High</option><option value="Medium">Medium</option><option value="Low">Low</option>
                </select>
              </div>
            </div>
            <div><label className={labelCls}>Contact Phone</label><input className={inputCls} value={reqForm.phone} onChange={(e) => setReqForm((p) => ({ ...p, phone: e.target.value }))} /></div>
            <div><label className={labelCls}>Subject *</label><input className={inputCls} required placeholder="e.g. Urgent B+ Blood Needed" value={reqForm.subject} onChange={(e) => setReqForm((p) => ({ ...p, subject: e.target.value }))} /></div>
            <div><label className={labelCls}>Details</label><textarea rows={3} className={inputCls} value={reqForm.description} onChange={(e) => setReqForm((p) => ({ ...p, description: e.target.value }))} /></div>
            <div className="flex justify-end gap-2 pt-3 border-t border-border">
              <Button variant="outline" onClick={() => setHelpModal(false)}>Cancel</Button>
              <Button type="submit">Submit Request</Button>
            </div>
          </form>
        </Modal>
      </div>
    )
  }

  const categoryBadgeCls = (cat) => {
    const c = String(cat || '').toLowerCase()
    if (c === 'event') return 'bg-blue-500/10 text-blue-600 border-blue-500/20'
    if (c === 'announcement') return 'bg-amber-500/10 text-amber-600 border-amber-500/20'
    return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
  }

  return (
    <div className="space-y-5 animate-slide-up">
      {/* Header + Search + Category Filter Pills */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text tracking-tight">News &amp; Events</h2>
          <p className="text-sm text-text-secondary mt-0.5">Community announcements, digital invitations, and event RSVP.</p>
        </div>
        <SearchInput
          wrapperClassName="relative w-full sm:w-72"
          value={newsSearch}
          onChange={(e) => setNewsSearch(e.target.value)}
          placeholder="Search news, events, venue..."
        />
      </div>

      {newsCategories.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {newsCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setNewsCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                newsCategory === cat
                  ? 'bg-primary text-white border-primary shadow-sm'
                  : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary hover:text-text'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Loading Skeleton */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-surface border border-border rounded-2xl overflow-hidden animate-pulse">
              <div className="aspect-[4/3] bg-surface-secondary" />
              <div className="p-4 space-y-2.5">
                <div className="h-4 w-24 rounded-full bg-surface-secondary" />
                <div className="h-5 w-3/4 rounded bg-surface-secondary" />
                <div className="h-3.5 w-full rounded bg-surface-secondary/70" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredNews.length === 0 ? (
        <div className="bg-surface border border-border rounded-2xl p-12 text-center shadow-sm space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary mx-auto flex items-center justify-center">
            <Newspaper className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-text">No news or events found</p>
          <p className="text-xs text-text-secondary">
            {newsSearch || newsCategory !== 'All' ? 'Try changing your search or category filter.' : 'Community updates will appear here once published.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredNews.map((ev) => (
            <article
              key={ev.id}
              className="group bg-surface border border-border rounded-2xl shadow-sm hover:shadow-md hover:border-primary/30 transition-all overflow-hidden flex flex-col"
            >
              {/* Full non-cropped Image / Flyer Box */}
              <div
                className={`relative aspect-[4/3] bg-slate-50/80 border-b border-border/60 flex items-center justify-center overflow-hidden ${ev.image ? 'cursor-zoom-in' : ''}`}
                onClick={() => {
                  if (ev.image) setPreviewImg({ url: assetUrl(ev.image), title: ev.title || 'News & Event' })
                }}
              >
                {ev.image ? (
                  <img
                    src={assetUrl(ev.image)}
                    alt={ev.title}
                    className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-text-secondary/50">
                    <Newspaper className="w-10 h-10" />
                    <span className="text-xs font-medium">No Image</span>
                  </div>
                )}
                {ev.category && (
                  <span className={`absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[11px] font-bold border backdrop-blur-sm ${categoryBadgeCls(ev.category)}`}>
                    {ev.category}
                  </span>
                )}
              </div>

              {/* Card Content */}
              <div className="p-4 sm:p-5 flex-1 flex flex-col gap-2">
                {ev.date && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary">
                    <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span>{formatDate(ev.date)}</span>
                  </p>
                )}

                <h3 className="font-bold text-text text-base leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                  {ev.title}
                </h3>

                {ev.location && (
                  <p className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
                    <MapPin className="w-3.5 h-3.5 text-primary/80 shrink-0" />
                    <span className="truncate">{ev.location}</span>
                  </p>
                )}

                {ev.description && (
                  <p className="text-xs text-text-secondary leading-relaxed line-clamp-2 mt-0.5">
                    {ev.description}
                  </p>
                )}
              </div>

              {/* Card Footer Actions */}
              <div className="px-4 sm:px-5 py-3 border-t border-border/70 bg-surface-secondary/30 flex items-center justify-between gap-2">
                {ev.category === 'Event' ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-text-secondary">
                    <Users className="w-3.5 h-3.5 text-primary/80" />
                    {ev.rsvp_count || 0} going
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSelectedNews(ev)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Read More
                  </button>
                )}

                <div className="flex items-center gap-1.5">
                  {ev.category === 'Event' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setInviteModal(ev)}
                        className="px-2.5 py-1.5 rounded-lg border border-border bg-surface hover:bg-surface-secondary text-[11px] font-bold text-text cursor-pointer transition-colors"
                      >
                        Invite
                      </button>
                      {ev.my_rsvp === 'going' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-[11px] font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Joined
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleRsvp(ev, 'going')}
                          className="px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-[11px] font-bold cursor-pointer transition-colors"
                        >
                          RSVP
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSelectedNews(ev)}
                      className="px-3 py-1.5 rounded-lg border border-border bg-surface hover:bg-surface-secondary text-[11px] font-bold text-text cursor-pointer transition-colors"
                    >
                      View
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Full Details Modal */}
      {selectedNews && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setSelectedNews(null)}
        >
          <div
            className="bg-surface border border-border rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {selectedNews.image && (
              <div
                className="bg-slate-50 border-b border-border flex items-center justify-center max-h-[50vh] overflow-hidden shrink-0 cursor-zoom-in"
                onClick={() => setPreviewImg({ url: assetUrl(selectedNews.image), title: selectedNews.title })}
              >
                <img
                  src={assetUrl(selectedNews.image)}
                  alt={selectedNews.title}
                  className="max-h-[50vh] w-auto object-contain"
                />
              </div>
            )}
            <div className="p-6 overflow-y-auto space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {selectedNews.category && (
                      <span className={`px-2.5 py-0.5 rounded-full font-bold border ${categoryBadgeCls(selectedNews.category)}`}>
                        {selectedNews.category}
                      </span>
                    )}
                    {selectedNews.date && (
                      <span className="inline-flex items-center gap-1 text-text-secondary font-medium">
                        <Calendar className="w-3.5 h-3.5 text-primary" />
                        {formatDate(selectedNews.date)}
                      </span>
                    )}
                    {selectedNews.location && (
                      <span className="inline-flex items-center gap-1 text-text-secondary font-medium">
                        <MapPin className="w-3.5 h-3.5 text-primary" />
                        {selectedNews.location}
                      </span>
                    )}
                  </div>
                  <h3 className="text-xl font-bold text-text leading-snug">{selectedNews.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedNews(null)}
                  className="p-1.5 rounded-lg text-text-secondary hover:bg-surface-secondary shrink-0 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {selectedNews.description && (
                <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-line">
                  {selectedNews.description}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Clean Printable Digital Invitation Modal */}
      {inviteModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setInviteModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-2 w-full bg-[#363F4B]" />
            <div className="px-6 py-4 flex items-center justify-between border-b border-slate-100 bg-slate-50/60">
              <img src={logoImg} alt="Shri Surat Kshatriya Samaj Trust" className="h-10 w-auto object-contain" />
              <button type="button" onClick={() => setInviteModal(null)} className="p-1 rounded-lg text-slate-400 hover:bg-slate-200/70 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 text-center space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#eaa68b]">You Are Cordially Invited</p>
              <h3 className="text-xl font-bold text-slate-900">{inviteModal.title}</h3>
              <div className="pt-2 space-y-1.5 text-sm text-slate-600">
                {inviteModal.date && (
                  <p className="inline-flex items-center justify-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#eaa68b]" />
                    <span>{formatDate(inviteModal.date)}</span>
                  </p>
                )}
                {inviteModal.location && (
                  <p className="flex items-center justify-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#eaa68b]" />
                    <span>{inviteModal.location}</span>
                  </p>
                )}
              </div>
              {inviteModal.description && (
                <p className="text-xs text-slate-500 leading-relaxed pt-1 whitespace-pre-line">{inviteModal.description}</p>
              )}
              <div className="pt-4 flex justify-center gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
                >
                  Print Invite
                </button>
                <button
                  type="button"
                  onClick={() => { handleRsvp(inviteModal, 'going'); setInviteModal(null) }}
                  className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  Confirm RSVP
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ImagePreviewModal
        isOpen={Boolean(previewImg.url)}
        imageUrl={previewImg.url}
        title={previewImg.title}
        onClose={() => setPreviewImg({ url: '', title: '' })}
      />
    </div>
  )
}
