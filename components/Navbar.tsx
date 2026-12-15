'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/app/lib/supabase'
import { usePathname } from 'next/navigation'

export default function Navbar() {
  const [user, setUser] = useState<any>(null)
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const pathname = usePathname()

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('aigen_theme') : null
    if (saved === 'light') {
      setTheme('light')
      document.documentElement.classList.add('light')
    }

    const syncParticipant = async (u: any) => {
      if (!u?.id || !u?.email) return
      try {
        await supabase.from('participants').upsert({
          id: u.id,
          email: u.email,
          provider: u.app_metadata?.provider || 'email',
          last_seen_at: new Date().toISOString(),
        })
      } catch {
        // Ignore if participants table is not yet created
      }
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      if (session?.user) syncParticipant(session.user)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      if (session?.user) syncParticipant(session.user)
    })

    return () => subscription.unsubscribe()
  }, [])

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    localStorage.setItem('aigen_theme', next)
    if (next === 'light') {
      document.documentElement.classList.add('light')
    } else {
      document.documentElement.classList.remove('light')
    }
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    window.location.href = '/'
  }

  const links = [
    { href: '/', label: 'Overview' },
    { href: '/announcements', label: 'Announcements' },
    { href: '/submit', label: 'Submit' },
    { href: '/submissions', label: 'Projects' },
  ]

  return (
    <header className="border-b border-zinc-850 bg-zinc-950/95 sticky top-0 z-50 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 min-h-[64px] flex flex-wrap items-center justify-between gap-3">
        
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0 group transition-opacity">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.jpg"
            alt="AI Generation Club"
            className="w-8 h-8 rounded-lg object-cover ring-1 ring-emerald-500/30 group-hover:ring-emerald-400/50 transition-all shrink-0"
          />
          <div className="flex flex-col">
            <span className="text-sm font-semibold tracking-tight text-zinc-100 group-hover:text-white transition-colors leading-none">
              AI Generation Club
            </span>
            <span className="text-[10px] text-emerald-400/90 font-medium tracking-wide uppercase mt-1 leading-none">
              AIGen Hackathon
            </span>
          </div>
        </Link>

        {/* Navigation Links */}
        <nav className="flex items-center gap-1 text-xs overflow-x-auto py-1">
          {links.map((link) => {
            const isActive = pathname === link.href
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3 py-1.5 rounded-md transition-all whitespace-nowrap font-medium ${
                  isActive
                    ? 'bg-zinc-800 text-white shadow-xs'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60'
                }`}
              >
                {link.label}
              </Link>
            )
          })}
        </nav>

        {/* Auth / Profile + Theme Toggle */}
        <div className="flex items-center gap-2.5 text-xs">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle light/dark mode"
            title={theme === 'dark' ? 'Switch to Bright Light Mode' : 'Switch to Dark Mode'}
            className="px-2.5 py-1.5 rounded-md border border-zinc-800 bg-zinc-900/70 hover:bg-zinc-800 text-zinc-300 hover:text-white transition-colors text-xs"
          >
            {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
          </button>
          {user ? (
            <div className="flex items-center gap-3 pl-3 border-l border-zinc-800">
              <span className="text-zinc-400 font-mono text-[11px] hidden sm:inline-block max-w-[140px] truncate">
                {user.email}
              </span>
              <button
                onClick={handleSignOut}
                className="text-zinc-400 hover:text-red-400 text-xs transition-colors"
              >
                Sign out
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              className="bg-zinc-100 hover:bg-white text-zinc-950 font-medium px-3.5 py-1.5 rounded-md text-xs transition-all shadow-xs"
            >
              Sign In
            </Link>
          )}
        </div>

      </div>
    </header>
  )
}
