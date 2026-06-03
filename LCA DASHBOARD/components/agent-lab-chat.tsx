'use client'

import { useState, useRef, useEffect } from 'react'
import { Send, Plus, Settings, MessageSquare, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

interface Session {
  id: string
  name: string
  messages: Message[]
  createdAt: Date
}

interface Agent {
  name: string
  folder: string
  description: string
}

export function AgentLabChat() {
  const [agents, setAgents] = useState<Agent[]>([])
  const [selectedAgent, setSelectedAgent] = useState<string>('')
  const [sessions, setSessions] = useState<Session[]>([])
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  
  const activeSession = sessions.find(s => s.id === activeSessionId)
  
  // Cargar agentes disponibles al montar
  useEffect(() => {
    fetch('http://localhost:8001/agents')
      .then(r => r.json())
      .then(data => {
        setAgents(data)
        if (data.length > 0) setSelectedAgent(data[0].folder)
      })
      .catch(console.error)
  }, [])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const createNewSession = () => {
    const newSession: Session = {
      id: `session_${Date.now()}`,
      name: `Session ${sessions.length + 1}`,
      messages: [],
      createdAt: new Date()
    }
    setSessions(prev => [...prev, newSession])
    setActiveSessionId(newSession.id)
    setMessages([])
  }
  
  const deleteSession = (sessionId: string) => {
    setSessions(prev => prev.filter(s => s.id !== sessionId))
    if (activeSessionId === sessionId) {
      setActiveSessionId(null)
      setMessages([])
    }
  }
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    console.log('[Chat] Submit triggered')
    console.log('[Chat] Input:', input)
    console.log('[Chat] isLoading:', isLoading)
    console.log('[Chat] activeSession:', activeSession)
    console.log('[Chat] selectedAgent:', selectedAgent)
    
    if (!input.trim() || isLoading || !activeSession || !selectedAgent) {
      console.log('[Chat] Validation failed - returning early')
      return
    }

    const userMessage = input.trim()
    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: userMessage }])
    setIsLoading(true)

    try {
      console.log('[Chat] Sending fetch to backend...')
      const response = await fetch(`http://localhost:8001/agents/${selectedAgent}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: userMessage,
          session_id: activeSession.id
        }),
      })
      
      console.log('[Chat] Response status:', response.status)
      console.log('[Chat] Response OK:', response.ok)

      if (!response.ok) {
        const errorText = await response.text()
        console.error('[Chat] Error response:', errorText)
        throw new Error(`HTTP ${response.status}: ${errorText}`)
      }

      const data = await response.json()
      console.log('[Chat] Response data:', data)
      
      const reply = data.reply || data.response || data.message || JSON.stringify(data)
      setMessages(prev => [...prev, { role: 'assistant', content: reply }])
    } catch (err) {
      console.error('[Chat] Error:', err)
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: `Error: ${err instanceof Error ? err.message : 'Unknown error'}` 
      }])
    } finally {
      setIsLoading(false)
      console.log('[Chat] Submit complete')
    }
  }

  return (
    <div className="h-screen w-full flex bg-card">
      {/* Sidebar */}
      <div className="w-64 border-r border-border bg-background flex flex-col">
        {/* Agent Selector */}
        <div className="p-4 border-b border-border">
          <label className="text-xs text-muted-foreground uppercase">Agent</label>
          <select
            value={selectedAgent}
            onChange={(e) => setSelectedAgent(e.target.value)}
            className="w-full mt-1 p-2 text-sm bg-secondary rounded border"
          >
            {agents.map(agent => (
              <option key={agent.folder} value={agent.folder}>
                {agent.name}
              </option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground mt-1">
            {agents.find(a => a.folder === selectedAgent)?.description || 'Select an agent'}
          </p>
        </div>
        
        {/* Sidebar Header */}
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm text-foreground">Sessions</h3>
            <Button 
              variant="ghost" 
              size="icon"
              onClick={createNewSession}
              className="h-8 w-8"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>
        
        {/* Sessions List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {sessions.length === 0 && (
            <p className="text-xs text-muted-foreground p-2">
              No sessions. Click + to create one.
            </p>
          )}
          {sessions.map(session => (
            <div
              key={session.id}
              onClick={() => setActiveSessionId(session.id)}
              className={cn(
                'flex items-center justify-between p-2 rounded-lg cursor-pointer text-sm',
                activeSessionId === session.id
                  ? 'bg-primary/10 text-primary'
                  : 'hover:bg-secondary text-foreground'
              )}
            >
              <div className="flex items-center gap-2 truncate">
                <MessageSquare className="h-4 w-4" />
                <span className="truncate">{session.name}</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={(e) => { e.stopPropagation(); deleteSession(session.id); }}
                className="h-6 w-6 opacity-0 group-hover:opacity-100"
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
      </div>
      
      {/* Chat Panel */}
      <div className="flex-1 flex flex-col h-full">
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-4 border-b border-border flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-foreground">
                {activeSession ? activeSession.name : 'No active session'}
              </h2>
              {selectedAgent && (
                <p className="text-xs text-muted-foreground mt-1">
                  Agent: {selectedAgent}
                </p>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSettings(!showSettings)}
              className="gap-2"
            >
              <Settings className="h-4 w-4" />
              Settings
            </Button>
          </div>
          
          {/* Settings Panel */}
          {showSettings && (
            <div className="p-4 border-b border-border bg-secondary/50">
              <p className="text-sm text-muted-foreground">
                Memory Type: PostgreSQL | Skills: Default | Model: gemini-2.0-flash
              </p>
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && (
              <div className="text-center text-muted-foreground text-sm py-8">
                <p>Ask me about trading analysis,</p>
                <p>market conditions, or any asset.</p>
              </div>
            )}
            {messages.map((message, index) => (
              <div
                key={index}
                className={cn(
                  'max-w-[90%] rounded-lg px-3 py-2 text-sm',
                  message.role === 'user'
                    ? 'ml-auto bg-primary text-primary-foreground'
                    : 'bg-secondary text-secondary-foreground'
                )}
              >
                {message.content}
              </div>
            ))}
            {isLoading && (
              <div className="bg-secondary text-secondary-foreground max-w-[90%] rounded-lg px-3 py-2 text-sm">
                <span className="animate-pulse">Thinking...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="p-4 border-t border-border">
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => {
                  console.log('[Input] onChange:', e.target.value)
                  setInput(e.target.value)
                }}
                placeholder="Ask about the market..."
                className="flex-1 px-3 py-2 text-sm bg-secondary text-foreground rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-ring"
                disabled={isLoading}
              />
              <Button 
                type="submit" 
                size="icon" 
                disabled={isLoading || !input.trim() || !selectedAgent || !activeSession}
                className="shrink-0"
                title={!selectedAgent ? "Select an agent first" : !activeSession ? "Create a session first" : !input.trim() ? "Type a message" : isLoading ? "Processing..." : "Send"}
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
