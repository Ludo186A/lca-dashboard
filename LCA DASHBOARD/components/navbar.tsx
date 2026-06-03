'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BarChart3, BookOpen, MessageCircle, FlaskConical } from 'lucide-react'
import { ThemeToggle } from '@/components/theme-toggle'
import { cn } from '@/lib/utils'

export function Navbar() {
  const pathname = usePathname()
  
  return (
    <header className="sticky top-0 z-30 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-14 items-center justify-between px-6">
        <div className="flex items-center gap-6">
          <Link href="/dashboard/overview" className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-primary" />
            <span className="font-semibold">LCA Dashboard</span>
          </Link>
          
          <nav className="flex items-center gap-1">
            <Link 
              href="/dashboard/overview"
              className={cn(
                'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                pathname === '/dashboard/overview'
                  ? 'bg-emerald-500/10 text-emerald-500'
                  : 'text-slate-400 hover:text-foreground hover:bg-slate-800/50'
              )}
            >
              Overview
            </Link>
            <Link 
              href="/dashboard/journal"
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                pathname?.startsWith('/dashboard/journal')
                  ? 'bg-emerald-500/10 text-emerald-500'
                  : 'text-slate-400 hover:text-foreground hover:bg-slate-800/50'
              )}
            >
              <BookOpen className="w-4 h-4" />
              Journal
            </Link>
            <Link 
              href="/dashboard/chat"
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                pathname?.startsWith('/dashboard/chat')
                  ? 'bg-emerald-500/10 text-emerald-500'
                  : 'text-slate-400 hover:text-foreground hover:bg-slate-800/50'
              )}
            >
              <MessageCircle className="w-4 h-4" />
              Chat
            </Link>
            <Link 
              href="/dashboard/agent-lab"
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                pathname?.startsWith('/dashboard/agent-lab')
                  ? 'bg-emerald-500/10 text-emerald-500'
                  : 'text-slate-400 hover:text-foreground hover:bg-slate-800/50'
              )}
            >
              <FlaskConical className="w-4 h-4" />
              Lab
            </Link>
          </nav>
        </div>
        
        <div className="flex items-center gap-2">
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
