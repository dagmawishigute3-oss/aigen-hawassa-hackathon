'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/app/lib/supabase'

interface Announcement {
  id: string
  title: string
  content: string
  category: string
  is_pinned: boolean
  created_at: string
}

interface TeamMember {
  id?: string
  name: string
  role: string
  type: 'organizer' | 'collaborator'
  organization?: string
  bio?: string
}

interface ScheduleItem {
  id?: string
  time: string
  title: string
  description: string
}

const DEFAULT_ORGANIZERS: TeamMember[] = [
  { name: 'Dagmawi Shigute', role: 'Lead Organizer & Technical Director', type: 'organizer' },
  { name: 'Dereje Gimbo', role: 'Organizing Committee & Mentorship', type: 'organizer' },
  { name: 'Melaku Tamagn', role: 'Organizing Committee & Operations', type: 'organizer' },
  { name: 'Medan Habtamu', role: 'Organizing Committee & Communications', type: 'organizer' },
  { name: 'Befkir Muluneh', role: 'Organizing Committee & Logistics', type: 'organizer' },
]

export default function Home() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(true)
  const [submissionCount, setSubmissionCount] = useState<number>(0)
  const [activeFaq, setActiveFaq] = useState<number | null>(null)
  const [activeGuideline, setActiveGuideline] = useState<number>(0)
  const [activeSprintDay, setActiveSprintDay] = useState<number>(0)
  const [sparkIndex, setSparkIndex] = useState<number>(0)
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(DEFAULT_ORGANIZERS)

  const projectSparks = [
    'AI Amharic/Sidama voice assistant for local clinics',
    'Smart Ethiopian lake & agri-sensor dashboard',
    'AI study copilot for Ethiopian high schoolers',
    'Instant receipt & inventory tracker for local shops',
  ]

  // Countdown timer to deadline
  const [deadlineDate, setDeadlineDate] = useState<string | null>(null)
  const [loadingDeadline, setLoadingDeadline] = useState(true)
  const [timeLeft, setTimeLeft] = useState({
    days: '00',
    hours: '00',
    minutes: '00',
    seconds: '00',
  })

  // Schedule state
  const [schedule, setSchedule] = useState<ScheduleItem[]>([])
  const [loadingSchedule, setLoadingSchedule] = useState(true)

  useEffect(() => {
    async function loadAnnouncements() {
      try {
        const { data, error } = await supabase
          .from('announcements')
          .select('*')
          .order('is_pinned', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(3)

        if (!error && data) {
          setAnnouncements(data)
        }
      } catch (err) {
        console.error('Error loading announcements:', err)
      } finally {
        setLoadingAnnouncements(false)
      }
    }

    async function loadStats() {
      try {
        const { count, error } = await supabase
          .from('submissions')
          .select('*', { count: 'exact', head: true })

        if (!error && count !== null) {
          setSubmissionCount(count)
        }
      } catch (e) {
        console.error('Stats load error', e)
      }
    }

    async function loadOrganizers() {
      try {
        const { data, error } = await supabase
          .from('organizers')
          .select('*')
          .order('created_at', { ascending: true })

        if (!error && data && data.length > 0) {
          const COMMITTEE_ORDER: Record<string, number> = {
            'dagmawi shigute': 1,
            'dereje gimbo': 2,
            'melaku tamagn': 3,
            'medan habtamu': 4,
            'befkir muluneh': 5,
          }
          const sorted = [...data].sort((a, b) => {
            const pA = COMMITTEE_ORDER[a.name.trim().toLowerCase()] ?? 999
            const pB = COMMITTEE_ORDER[b.name.trim().toLowerCase()] ?? 999
            if (pA !== pB) return pA - pB
            return (a.created_at || '').localeCompare(b.created_at || '')
          })
          setTeamMembers(sorted)
        }
      } catch (e) {
        // Fallback to DEFAULT_ORGANIZERS if table not created yet
      }
    }

    async function loadDeadline() {
      setLoadingDeadline(true)
      // Query Supabase event_settings table
      try {
        const { data, error } = await supabase
          .from('event_settings')
          .select('value')
          .eq('key', 'submission_deadline')
          .maybeSingle()

        if (!error && data?.value && data.value.trim() !== '' && data.value !== 'null') {
          setDeadlineDate(data.value)
          setLoadingDeadline(false)
          return
        }
      } catch (e) {
        // Fallback
      }

      // If no deadline in Supabase, ensure it is null and clean localStorage
      if (typeof window !== 'undefined') {
        localStorage.removeItem('aigen_hackathon_deadline')
      }

      setDeadlineDate(null)
      setLoadingDeadline(false)
    }

    async function loadSchedule() {
      setLoadingSchedule(true)
      try {
        const { data, error } = await supabase
          .from('event_settings')
          .select('value')
          .eq('key', 'event_schedule')
          .maybeSingle()

        if (!error && data?.value) {
          const parsed = JSON.parse(data.value)
          if (Array.isArray(parsed) && parsed.length > 0) {
            setSchedule(parsed)
            setLoadingSchedule(false)
            return
          }
        }
      } catch (e) {}

      if (typeof window !== 'undefined') {
        localStorage.removeItem('aigen_hackathon_schedule')
      }

      setSchedule([])
      setLoadingSchedule(false)
    }

    loadAnnouncements()
    loadStats()
    loadOrganizers()
    loadDeadline()
    loadSchedule()
  }, [])

  // Timer interval reacting to deadlineDate
  useEffect(() => {
    if (!deadlineDate) return

    const targetDate = new Date(deadlineDate).getTime()

    const updateTimer = () => {
      const now = new Date().getTime()
      const distance = targetDate - now

      if (distance <= 0) {
        setTimeLeft({ days: '00', hours: '00', minutes: '00', seconds: '00' })
      } else {
        const days = Math.floor(distance / (1000 * 60 * 60 * 24))
        const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
        const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60))
        const seconds = Math.floor((distance % (1000 * 60)) / 1000)

        setTimeLeft({
          days: String(days).padStart(2, '0'),
          hours: String(hours).padStart(2, '0'),
          minutes: String(minutes).padStart(2, '0'),
          seconds: String(seconds).padStart(2, '0'),
        })
      }
    }

    updateTimer()
    const interval = setInterval(updateTimer, 1000)
    return () => clearInterval(interval)
  }, [deadlineDate])

  const faqs = [
    {
      q: 'Can we use AI code tools like Cursor, Claude, or ChatGPT?',
      a: 'Yes, full use of AI tools is encouraged. Contestants are evaluated on solving real problems, project usability, and effective implementation.',
    },
    {
      q: 'Do contestants compete in teams or individually?',
      a: 'Contestants compete individually. Every participant creates their own account, builds their own prototype, and submits their work under their own name.',
    },
    {
      q: 'What is required for final submission?',
      a: 'A working prototype (web application, mobile app, or software script) along with a link to your public code repository, your 5-day AI prompt summary, and an optional live demo link.',
    },
    {
      q: 'How will projects be evaluated?',
      a: 'Judges assess five areas: Innovation, AI Integration, Technical Execution, Local Impact in Ethiopia, and Presentation quality (10 points each, 50 points total).',
    },
    {
      q: 'Who owns my project code and idea?',
      a: 'You retain 100% ownership of everything you build. Organizers claim no rights to participant creations.',
    },
  ]

  return (
    <main className="relative min-h-screen bg-[#050507] text-zinc-100 antialiased pb-16 overflow-hidden">
      {/* Live Ticker Bar */}
      <div className="border-b border-emerald-500/20 bg-emerald-950/20 backdrop-blur-md overflow-hidden py-2">
        <div className="animate-marquee flex items-center gap-8 text-[11px] font-mono uppercase tracking-widest text-emerald-300/90">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="flex items-center gap-8 shrink-0">
              <span className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" /> AIGEN HACKATHON 2026</span>
              <span className="text-zinc-600">•</span>
              <span>5-DAY ONLINE SPRINT</span>
              <span className="text-zinc-600">•</span>
              <span>SOLO BUILDERS</span>
              <span className="text-zinc-600">•</span>
              <span>ETHIOPIA • NATIONWIDE</span>
              <span className="text-zinc-600">•</span>
              <span>POWERED BY AI GENERATION CLUB</span>
              <span className="text-zinc-600">•</span>
            </div>
          ))}
        </div>
      </div>

      {/* Dual Ambient Glow + Dot Grid */}
      <div className="pointer-events-none absolute inset-0 bg-dot-grid opacity-35 [mask-image:radial-gradient(ellipse_at_top,black_25%,transparent_75%)]" />
      <div className="pointer-events-none absolute -top-24 left-1/3 -translate-x-1/2 h-96 w-[38rem] rounded-full bg-emerald-500/15 blur-[110px]" />
      <div className="pointer-events-none absolute top-12 right-1/4 h-72 w-[28rem] rounded-full bg-cyan-500/10 blur-[110px]" />

      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 md:px-8 pt-10 space-y-16">
        
        {/* Hero Section */}
        <section className="space-y-6 pt-4 animate-fade-up">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.jpg"
              alt="AI Generation Club Logo"
              className="w-12 h-12 rounded-xl object-cover ring-1 ring-emerald-500/30 shadow-md"
            />
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-zinc-800 bg-zinc-900/80 text-xs text-zinc-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <span className="font-medium text-zinc-200">AI Generation Club</span>
              <span className="text-zinc-600">•</span>
              <span className="text-zinc-400">AIGen Hackathon (Online)</span>
            </div>
          </div>

          <div className="space-y-4">
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.08] bg-gradient-to-b from-white via-zinc-100 to-zinc-400 bg-clip-text text-transparent">
              Build real software.{' '}
              <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
                Powered by AI.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-zinc-400 max-w-xl leading-relaxed">
              A 5-day solo online hackathon by <strong className="text-zinc-200 font-medium">AI Generation Club</strong>. Ship a working prototype for Ethiopia.
            </p>
          </div>
          
          <div className="pt-1 flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
            <Link 
              href="/submit" 
              className="bg-emerald-400 hover:bg-emerald-300 text-zinc-950 px-5 py-2.5 rounded-lg font-semibold transition-all shadow-lg shadow-emerald-500/20 hover:-translate-y-0.5"
            >
              Submit Project →
            </Link>
            <Link 
              href="/submissions" 
              className="border border-zinc-800 bg-zinc-900/70 hover:bg-zinc-800/80 hover:border-zinc-700 text-zinc-200 px-4 py-2.5 rounded-lg font-medium transition-all"
            >
              Explore Projects ({submissionCount})
            </Link>
            <Link 
              href="/announcements" 
              className="border border-zinc-800/80 bg-zinc-950/60 hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 px-4 py-2.5 rounded-lg font-medium transition-all"
            >
              Updates
            </Link>
            <button
              type="button"
              onClick={() => setSparkIndex((prev) => (prev + 1) % projectSparks.length)}
              className="border border-cyan-500/30 bg-cyan-950/20 hover:bg-cyan-950/40 text-cyan-300 px-4 py-2.5 rounded-lg font-mono text-xs transition-all"
            >
              ⚡ Spark Idea
            </button>
          </div>

          <div className="border border-cyan-500/20 bg-zinc-950/70 backdrop-blur-sm px-4 py-2.5 rounded-xl flex items-center justify-between gap-3 text-xs">
            <span className="text-zinc-400">
              <strong className="text-cyan-300 font-mono">IDEA SPARK:</strong> {projectSparks[sparkIndex]}
            </span>
            <button
              type="button"
              onClick={() => setSparkIndex((prev) => (prev + 1) % projectSparks.length)}
              className="text-[11px] font-mono text-cyan-400 hover:text-cyan-300 shrink-0"
            >
              Next →
            </button>
          </div>

          {/* Bento Quick-Stats Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
            {[
              { label: 'Duration', value: '5 Days' },
              { label: 'Format', value: 'Solo Builder' },
              { label: 'Venue', value: '100% Online' },
              { label: 'Submissions', value: `${submissionCount} Live` },
            ].map((stat) => (
              <div
                key={stat.label}
                className="border border-zinc-800/80 bg-zinc-950/70 backdrop-blur-sm px-4 py-3 rounded-xl flex flex-col justify-between"
              >
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">{stat.label}</span>
                <span className="text-sm font-semibold text-white mt-0.5">{stat.value}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Supporters & Sponsors Section (Above the Fold) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-200 font-mono">
                Backed &amp; Supported By
              </h2>
            </div>
            <span className="text-[11px] text-zinc-500 font-mono">Official Partners</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <a
              href="https://negusconsultants.com"
              target="_blank"
              rel="noreferrer"
              className="group border border-zinc-800/80 bg-zinc-950/75 backdrop-blur-sm hover:border-emerald-500/50 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-emerald-500/5 p-4 rounded-xl transition-all duration-300 flex items-center gap-3.5"
            >
              <div className="w-11 h-11 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center p-1.5 shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/supporters/negus.png" alt="Negus Consultants logo" className="w-full h-full object-contain" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <h3 className="font-semibold text-white text-sm group-hover:text-emerald-400 transition-colors truncate">
                    Negus Consultants
                  </h3>
                  <span className="text-[10px] text-zinc-500 group-hover:text-zinc-300 font-mono shrink-0">↗</span>
                </div>
                <p className="text-[11px] text-zinc-400 mt-0.5 line-clamp-2">
                  Global scholarships &amp; study-abroad guidance.
                </p>
              </div>
            </a>

            <div
              className="group border border-zinc-800/80 bg-zinc-950/75 backdrop-blur-sm hover:border-emerald-500/50 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-emerald-500/5 p-4 rounded-xl transition-all duration-300 flex items-center gap-3.5"
            >
              <div className="w-11 h-11 rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden flex items-center justify-center shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/supporters/siltawi.jpg" alt="Siltawi logo" className="w-full h-full object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <h3 className="font-semibold text-white text-sm group-hover:text-emerald-400 transition-colors truncate">
                    Siltawi
                  </h3>
                </div>
                <p className="text-[11px] text-zinc-400 mt-0.5 line-clamp-2">
                  Tech &amp; innovation community supporter.
                </p>
              </div>
            </div>

            <a
              href="https://livery.site"
              target="_blank"
              rel="noreferrer"
              className="group border border-zinc-800/80 bg-zinc-950/75 backdrop-blur-sm hover:border-emerald-500/50 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-emerald-500/5 p-4 rounded-xl transition-all duration-300 flex items-center gap-3.5"
            >
              <div className="w-11 h-11 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center p-2 shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/supporters/livery.svg" alt="Livery logo" className="w-full h-full object-contain" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <h3 className="font-semibold text-white text-sm group-hover:text-emerald-400 transition-colors truncate">
                    Livery
                  </h3>
                  <span className="text-[10px] text-zinc-500 group-hover:text-zinc-300 font-mono shrink-0">↗</span>
                </div>
                <p className="text-[11px] text-zinc-400 mt-0.5 line-clamp-2">
                  Design kits for AI coding agents.
                </p>
              </div>
            </a>

            <a
              href="https://scholarxiv.com"
              target="_blank"
              rel="noreferrer"
              className="group border border-zinc-800/80 bg-zinc-950/75 backdrop-blur-sm hover:border-emerald-500/50 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-emerald-500/5 p-4 rounded-xl transition-all duration-300 flex items-center gap-3.5"
            >
              <div className="w-11 h-11 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center p-1.5 shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/supporters/scholarxiv.png" alt="ScholarXIV logo" className="w-full h-full object-contain invert" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <h3 className="font-semibold text-white text-sm group-hover:text-emerald-400 transition-colors truncate">
                    ScholarXIV
                  </h3>
                  <span className="text-[10px] text-zinc-500 group-hover:text-zinc-300 font-mono shrink-0">↗</span>
                </div>
                <p className="text-[11px] text-zinc-400 mt-0.5 line-clamp-2">
                  AI-powered research paper explorer.
                </p>
              </div>
            </a>

            <a
              href="https://play.google.com/store/search?q=Kiosk+KioskApp&c=apps"
              target="_blank"
              rel="noreferrer"
              className="group border border-zinc-800/80 bg-zinc-950/75 backdrop-blur-sm hover:border-emerald-500/50 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-emerald-500/5 p-4 rounded-xl transition-all duration-300 flex items-center gap-3.5"
            >
              <div className="w-11 h-11 rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden flex items-center justify-center shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/supporters/kiosk.jpg" alt="Kiosk Affiliate Program logo" className="w-full h-full object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <h3 className="font-semibold text-white text-sm group-hover:text-emerald-400 transition-colors truncate">
                    Kiosk Affiliate
                  </h3>
                  <span className="text-[10px] text-emerald-400 group-hover:text-emerald-300 font-mono shrink-0">
                    Download App ↗
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 mt-0.5 line-clamp-2">
                  Kiosk Affiliate Program &amp; mobile app.
                </p>
              </div>
            </a>

            <div
              className="group border border-zinc-800/80 bg-zinc-950/75 backdrop-blur-sm hover:border-emerald-500/50 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-emerald-500/5 p-4 rounded-xl transition-all duration-300 flex items-center gap-3.5"
            >
              <div className="w-11 h-11 rounded-xl bg-white border border-zinc-800 overflow-hidden flex items-center justify-center p-1 shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/supporters/ktechnologies.jpg" alt="K Technologies logo" className="w-full h-full object-contain" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                    <h3 className="font-semibold text-white text-sm group-hover:text-emerald-400 transition-colors truncate">
                      ሊቅ Technologies
                    </h3>
                  <span className="text-[10px] text-zinc-400 font-mono shrink-0">Laptops</span>
                </div>
                <p className="text-[11px] text-zinc-400 mt-0.5 line-clamp-2">
                  Affordable laptops for builders (by Kiosk).
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Official Promotional Video */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-200 font-mono">
                Official Promo Video
              </h2>
            </div>
            <span className="text-[11px] text-zinc-500 font-mono">Watch • 2026</span>
          </div>
          <div className="border border-zinc-800/80 bg-zinc-950/80 rounded-2xl overflow-hidden shadow-2xl shadow-emerald-500/5">
            <div className="aspect-video w-full bg-black">
              <video
                src="/promo.mp4"
                autoPlay
                muted
                loop
                playsInline
                controls
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* Countdown Timer */}
        <section className="border border-zinc-800/80 bg-zinc-900/40 p-5 sm:p-6 rounded-xl space-y-4">
          <div className="flex justify-between items-center text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span className="font-medium text-zinc-200">Submission Window Closes In</span>
            </div>
            <span className="font-mono text-[11px] text-zinc-400">
              {loadingDeadline ? (
                'Checking deadline...'
              ) : deadlineDate ? (
                new Date(deadlineDate).toLocaleString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              ) : (
                'Pending organizer announcement'
              )}
            </span>
          </div>

          {loadingDeadline ? (
            <div className="py-8 text-center text-xs text-zinc-500 font-mono animate-pulse">
              Loading countdown deadline...
            </div>
          ) : !deadlineDate ? (
            <div className="py-5 px-4 border border-zinc-850 bg-zinc-950/70 rounded-lg flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-center sm:text-left space-y-1">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Registration Open • Official Kickoff Soon
                </div>
                <p className="text-xs text-zinc-400">
                  Create your solo builder account now. The live countdown will start as soon as organizers lock the kickoff time.
                </p>
              </div>
              <Link
                href="/auth"
                className="shrink-0 bg-zinc-100 hover:bg-white text-zinc-950 px-4 py-2 rounded-lg text-xs font-semibold transition-colors"
              >
                Register Now →
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-2.5 sm:gap-3 text-center">
              <div className="bg-zinc-950/80 border border-zinc-800/80 py-3 rounded-lg">
                <span className="text-2xl sm:text-3xl font-semibold font-mono text-white block">{timeLeft.days}</span>
                <span className="text-[10px] text-zinc-400 uppercase tracking-wider mt-0.5 block font-medium">Days</span>
              </div>
              <div className="bg-zinc-950/80 border border-zinc-800/80 py-3 rounded-lg">
                <span className="text-2xl sm:text-3xl font-semibold font-mono text-white block">{timeLeft.hours}</span>
                <span className="text-[10px] text-zinc-400 uppercase tracking-wider mt-0.5 block font-medium">Hours</span>
              </div>
              <div className="bg-zinc-950/80 border border-zinc-800/80 py-3 rounded-lg">
                <span className="text-2xl sm:text-3xl font-semibold font-mono text-white block">{timeLeft.minutes}</span>
                <span className="text-[10px] text-zinc-400 uppercase tracking-wider mt-0.5 block font-medium">Minutes</span>
              </div>
              <div className="bg-zinc-950/80 border border-zinc-800/80 py-3 rounded-lg">
                <span className="text-2xl sm:text-3xl font-semibold font-mono text-white block">{timeLeft.seconds}</span>
                <span className="text-[10px] text-zinc-400 uppercase tracking-wider mt-0.5 block font-medium">Seconds</span>
              </div>
            </div>
          )}
        </section>

        {/* Recent Announcements Feed */}
        <section className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-base font-semibold text-white">Latest Announcements</h2>
            <Link href="/announcements" className="text-xs text-zinc-400 hover:text-white transition-colors">
              All announcements →
            </Link>
          </div>

          {loadingAnnouncements ? (
            <div className="p-6 border border-zinc-800/80 bg-zinc-900/20 rounded-xl text-center text-xs text-zinc-500">
              Loading updates...
            </div>
          ) : announcements.length === 0 ? (
            <div className="p-6 border border-zinc-800/80 bg-zinc-900/20 rounded-xl text-center text-xs text-zinc-500">
              No recent announcements. Everything is running according to schedule.
            </div>
          ) : (
            <div className="space-y-3">
              {announcements.map((ann) => (
                <div
                  key={ann.id}
                  className="border border-zinc-800/80 bg-zinc-900/20 p-5 rounded-xl space-y-2 hover:border-zinc-700 transition-colors"
                >
                  <div className="flex justify-between items-center text-xs">
                    <div className="flex items-center gap-2">
                      {ann.is_pinned && (
                        <span className="text-[10px] bg-zinc-800 text-zinc-200 px-2 py-0.5 rounded font-medium">
                          Pinned
                        </span>
                      )}
                      <span className="text-[10px] text-zinc-400 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">
                        {ann.category || 'General'}
                      </span>
                      <h3 className="font-medium text-white">{ann.title}</h3>
                    </div>

                    <span className="text-zinc-500 text-[11px]">
                      {new Date(ann.created_at).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>

                  <p className="text-sm text-zinc-300 leading-relaxed pl-0.5">
                    {ann.content}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Interactive Guidelines & Format Explorer */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              <h2 className="text-base font-semibold text-white">How It Works</h2>
            </div>
            <span className="text-[11px] text-zinc-500 font-mono">Click to explore</span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
            {[
              { tag: '01', title: 'Solo Format', sub: 'Individual builders' },
              { tag: '02', title: '5-Day Sprint', sub: '100% online' },
              { tag: '03', title: 'AI-First', sub: 'Any AI tool allowed' },
              { tag: '04', title: 'Local Impact', sub: 'Solve real problems' },
            ].map((item, idx) => (
              <button
                key={item.tag}
                type="button"
                onClick={() => setActiveGuideline(idx)}
                className={`text-left p-4 rounded-xl border transition-all duration-200 ${
                  activeGuideline === idx
                    ? 'border-emerald-500/60 bg-emerald-950/20 shadow-md shadow-emerald-500/5 -translate-y-0.5'
                    : 'border-zinc-800/80 bg-zinc-950/60 hover:border-zinc-700'
                }`}
              >
                <span className={`text-[10px] font-mono ${activeGuideline === idx ? 'text-emerald-400' : 'text-zinc-500'}`}>
                  {item.tag}
                </span>
                <div className="font-semibold text-white text-sm mt-0.5">{item.title}</div>
                <div className="text-[11px] text-zinc-400">{item.sub}</div>
              </button>
            ))}
          </div>

          <div className="border border-zinc-800/80 bg-zinc-950/80 p-5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[11px] font-mono text-emerald-400 uppercase tracking-wider">
                {[
                  '01 • Individual Competition',
                  '02 • 5-Day Online Timeline',
                  '03 • Open AI Augmentation',
                  '04 • Community Relevance',
                ][activeGuideline]}
              </span>
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-2xl">
                {[
                  'Compete solo — create your own account, build your prototype independently, and submit under your name.',
                  '5 full days to ideate, code, test, and deploy from anywhere. Edit your submission anytime until the deadline.',
                  'Use Gemini, Claude, Cursor, ChatGPT, or v0 to build faster. Share your 5-day prompt journey when submitting.',
                  'Build for Ethiopia: agriculture, education, health clinic tools, fintech, or local commerce.',
                ][activeGuideline]}
              </p>
            </div>
            <Link
              href="/submit"
              className="shrink-0 bg-zinc-100 hover:bg-white text-zinc-950 px-4 py-2 rounded-md text-xs font-medium transition-colors text-center"
            >
              Submit Project →
            </Link>
          </div>
        </section>

        {/* Schedule */}
        <section className="space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-zinc-800/60">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              <h2 className="text-base font-semibold text-white">Event Schedule</h2>
            </div>
            <span className="text-xs text-zinc-500 font-mono">100% Online • Ethiopia</span>
          </div>

          {loadingSchedule ? (
            <div className="py-8 text-center text-xs text-zinc-500 font-mono animate-pulse">
              Loading schedule...
            </div>
          ) : schedule.length === 0 ? (
            <div className="space-y-3">
              <div className="grid grid-cols-5 gap-2">
                {[
                  { day: 'Day 1', label: 'Ideate' },
                  { day: 'Day 2', label: 'Prototype' },
                  { day: 'Day 3', label: 'AI Build' },
                  { day: 'Day 4', label: 'Polish' },
                  { day: 'Day 5', label: 'Ship' },
                ].map((d, idx) => (
                  <button
                    key={d.day}
                    type="button"
                    onClick={() => setActiveSprintDay(idx)}
                    className={`py-2.5 px-2 rounded-xl border text-center transition-all duration-200 ${
                      activeSprintDay === idx
                        ? 'border-emerald-500/60 bg-emerald-950/30 text-white -translate-y-0.5 shadow-sm shadow-emerald-500/10'
                        : 'border-zinc-800/80 bg-zinc-950/60 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                    }`}
                  >
                    <span className={`text-[10px] font-mono block ${activeSprintDay === idx ? 'text-emerald-400' : 'text-zinc-500'}`}>
                      {d.day}
                    </span>
                    <span className="text-xs font-semibold block mt-0.5">{d.label}</span>
                  </button>
                ))}
              </div>
              <div className="border border-zinc-800/80 bg-zinc-950/80 p-4 rounded-xl flex items-center justify-between gap-4 text-xs">
                <div>
                  <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider">
                    5-Day Sprint • Day {activeSprintDay + 1}
                  </span>
                  <p className="text-zinc-300 mt-1">
                    {[
                      'Pick a real Ethiopian community problem, scope your MVP, and log your Day 1 AI prompts.',
                      'Design your core UI & data flow. Connect your stack and start rapid prototyping.',
                      'Accelerate full-stack features with Gemini, Claude, Cursor, or v0.',
                      'Test edge cases, deploy your live demo URL, and refine your README.',
                      'Finalize your 5-day prompt summary and submit before the countdown hits zero.',
                    ][activeSprintDay]}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              {schedule.map((item, idx) => (
                <div key={item.id || idx} className="border border-zinc-800/80 bg-zinc-950/70 p-4 rounded-xl space-y-1.5">
                  <span className="text-emerald-400 font-mono text-[11px] block">{item.time}</span>
                  <h4 className="font-medium text-white text-sm">{item.title}</h4>
                  <p className="text-zinc-400 text-[11px] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Judges Panel Section */}
        <section className="space-y-6 pt-2">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-2 pb-3 border-b border-zinc-800/80">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                <h2 className="text-base font-semibold text-white">Judges Panel</h2>
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                Evaluating projects across innovation, AI integration, execution, and impact.
              </p>
            </div>
            <span className="text-[11px] text-zinc-500 font-mono">
              Official Evaluation Board
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {[
              { name: 'Anteneh Yimmam', role: 'Hackathon Judge' },
              { name: 'Yonatan Berihun', role: 'Hackathon Judge' },
              { name: 'Lielina Fekadu', role: 'Hackathon Judge' },
            ].map((judge) => {
              const initials = judge.name
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2)

              return (
                <div
                  key={judge.name}
                  className="border border-zinc-800/80 bg-zinc-950/70 backdrop-blur-sm hover:border-amber-500/40 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-amber-500/5 p-4 rounded-xl transition-all duration-300 space-y-2.5 flex flex-col justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-amber-950/60 border border-amber-500/40 text-amber-300 font-semibold text-xs flex items-center justify-center shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-medium text-white text-sm truncate">{judge.name}</h3>
                      <p className="text-[11px] text-zinc-400 truncate">{judge.role}</p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-zinc-850/60 flex items-center justify-between text-[11px]">
                    <span className="text-zinc-500">AIGen Hackathon</span>
                    <span className="text-[10px] px-2 py-0.5 rounded border bg-amber-950/40 text-amber-300 border-amber-800/40">
                      Judge
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* Organizers & Collaborators Section */}
        <section className="space-y-6 pt-2">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-2 pb-3 border-b border-zinc-800/80">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <h2 className="text-base font-semibold text-white">Organizers &amp; Leadership</h2>
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                The team behind the AI Generation Club and the 2026 AIGen Hackathon.
              </p>
            </div>
            <span className="text-[11px] text-zinc-500 font-mono">
              AI Generation Club • Ethiopia
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
            {teamMembers.map((member, idx) => {
              const initials = member.name
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2)

              return (
                <div
                  key={member.id || idx}
                  className="border border-zinc-800/80 bg-zinc-950/70 backdrop-blur-sm hover:border-emerald-500/40 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-emerald-500/5 p-4 rounded-xl transition-all duration-300 space-y-2.5 flex flex-col justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-emerald-950/60 border border-emerald-600/40 text-emerald-400 font-semibold text-xs flex items-center justify-center shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-medium text-white text-sm truncate">{member.name}</h3>
                      <p className="text-[11px] text-zinc-400 truncate">{member.role}</p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-zinc-850/60 flex items-center justify-between text-[11px]">
                    <span className="text-zinc-500">
                      {member.organization || 'AI Generation Club'}
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded border ${
                      member.type === 'collaborator'
                        ? 'bg-zinc-900 text-sky-400 border-sky-900/40'
                        : 'bg-emerald-950/40 text-emerald-400 border-emerald-800/40'
                    }`}>
                      {member.type === 'collaborator' ? 'Partner / Collaborator' : 'Organizer'}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* FAQ Accordion */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <h2 className="text-base font-semibold text-white">Frequently Asked Questions</h2>
          </div>

          <div className="space-y-2">
            {faqs.map((faq, index) => {
              const isOpen = activeFaq === index
              return (
                <div
                  key={index}
                  className="border border-zinc-800/80 bg-zinc-950/70 rounded-xl overflow-hidden transition-colors"
                >
                  <button
                    onClick={() => setActiveFaq(isOpen ? null : index)}
                    className="w-full text-left p-4 flex justify-between items-center text-sm font-medium text-zinc-200 hover:text-white transition-colors"
                  >
                    <span>{faq.q}</span>
                    <span className="text-zinc-500 text-xs ml-4 font-mono">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 text-xs text-zinc-400 leading-relaxed border-t border-zinc-900 pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        {/* Clean Human Footer */}
        <footer className="pt-8 pb-4 border-t border-zinc-800/80 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-zinc-500">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.jpg"
              alt="AI Generation Club"
              className="w-5 h-5 rounded-md object-cover ring-1 ring-emerald-500/30"
            />
            <span className="text-zinc-400 font-medium">AI Generation Club</span>
            <span className="text-zinc-600">•</span>
            <span>Ethiopia • © 2026</span>
          </div>
          <div className="flex items-center gap-4 text-zinc-400">
            <Link href="/auth" className="hover:text-white transition-colors">
              Register
            </Link>
            <Link href="/submissions" className="hover:text-white transition-colors">
              Projects
            </Link>
            <Link href="/announcements" className="hover:text-white transition-colors">
              Announcements
            </Link>
            <Link href="/submit" className="hover:text-white transition-colors">
              Submit
            </Link>
          </div>
        </footer>

      </div>
    </main>
  )
}
