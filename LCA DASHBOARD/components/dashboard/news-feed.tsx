'use client'

import { Newspaper } from 'lucide-react'

export function NewsFeed() {
  return (
    <div className="rounded-xl bg-slate-900/50 backdrop-blur-md border border-slate-800/50 p-5 shadow-lg">
      <div className="flex items-start gap-4">
        <div className="p-2 rounded-lg bg-slate-800/50">
          <Newspaper className="w-5 h-5 text-slate-500" />
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-1">
            Market News
          </h3>
          <p className="text-xs text-slate-600 mb-3">News Intelligence Pipeline</p>
          <div className="rounded-lg bg-slate-800/30 border border-slate-700/30 p-4 text-center">
            <p className="text-sm text-slate-400 mb-1">Coming Soon</p>
            <p className="text-xs text-slate-600">
              Automated news ingestion with FinBERT + RAG analysis planned for a future release.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
