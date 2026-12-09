import { NextRequest } from 'next/server'

// Parsed JSON body as an object, or null if the body is missing, malformed or not an object.
export async function readJsonBody(req: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    const body = await req.json()
    return body && typeof body === 'object' && !Array.isArray(body) ? body : null
  } catch {
    return null
  }
}
