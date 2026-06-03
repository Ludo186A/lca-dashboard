'use client'

interface NarrativeCardProps {
  narrative: string
}

export function NarrativeCard({ narrative }: NarrativeCardProps) {
  // Convert **text** to <strong>text</strong>
  const formatNarrative = (text: string) => {
    return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={index} className="text-foreground">{part.slice(2, -2)}</strong>
      }
      return part
    })
  }

  return (
    <div className="rounded-lg bg-card border border-border p-4">
      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
        Analysis Summary
      </h3>
      <p className="text-sm text-muted-foreground leading-relaxed">
        {formatNarrative(narrative)}
      </p>
    </div>
  )
}
