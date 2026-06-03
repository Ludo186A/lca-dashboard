'use client'

import { usePathname } from 'next/navigation'
import { Navbar } from '@/components/navbar'
import { ChatbotSidebar } from '@/components/chatbot-sidebar'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  
  // Extract asset name from path if on asset detail page
  const assetMatch = pathname.match(/\/dashboard\/asset\/(.+)/)
  const currentAsset = assetMatch ? decodeURIComponent(assetMatch[1]) : undefined

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pr-0">
        {children}
      </main>
      <ChatbotSidebar currentAsset={currentAsset} />
    </div>
  )
}
