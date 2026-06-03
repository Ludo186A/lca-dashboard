import { NextRequest, NextResponse } from 'next/server'
import path from 'path'
import fs from 'fs'

// Repo root = dashboard_review/../  (this file is at app/api/asset/[name]/charts/[module]/[filename]/route.ts)
const REPO_ROOT = process.env.NODE_ENV === 'production'
  ? '/workspace'
  : path.resolve(process.cwd(), '..')

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ name: string; module: string; filename: string }> }
) {
  const { name, module, filename } = await params

  const sanitize = (s: string) => decodeURIComponent(s).replace(/[^a-zA-Z0-9_\-\. ]/g, '').trim()
  const safeAsset    = sanitize(name)
  const safeModule   = sanitize(module)
  const safeFilename = sanitize(filename)

  if (!safeFilename.endsWith('.png')) {
    return NextResponse.json({ error: 'Invalid file type' }, { status: 400 })
  }

  const filePath = path.join(REPO_ROOT, 'storage', 'charts', safeAsset, safeModule, safeFilename)

  if (!fs.existsSync(filePath)) {
    return NextResponse.json(
      { error: 'Chart not found', path: filePath },
      { status: 404 }
    )
  }

  const buffer = fs.readFileSync(filePath)
  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    },
  })
}
