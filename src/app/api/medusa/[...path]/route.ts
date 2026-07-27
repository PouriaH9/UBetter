import { NextRequest, NextResponse } from "next/server"

function getBackendUrl() {
  return (
    process.env.MEDUSA_BACKEND_URL ||
    process.env.NEXT_PUBLIC_MEDUSA_URL ||
    ""
  ).replace(/\/$/, "")
}

async function proxy(req: NextRequest, path: string[]) {
  const backend = getBackendUrl()
  if (!backend) {
    return NextResponse.json({ message: "Medusa backend is not configured" }, { status: 503 })
  }

  const target = new URL(path.join("/"), `${backend}/`)
  target.search = req.nextUrl.search

  const headers = new Headers(req.headers)
  headers.delete("host")
  headers.delete("connection")

  const init: RequestInit & { duplex?: "half" } = {
    method: req.method,
    headers,
    redirect: "manual",
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = req.body
    init.duplex = "half"
  }

  const upstream = await fetch(target, init)
  const responseHeaders = new Headers(upstream.headers)
  responseHeaders.delete("content-encoding")
  responseHeaders.delete("content-length")

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  })
}

type RouteContext = { params: Promise<{ path: string[] }> }

export async function GET(req: NextRequest, context: RouteContext) {
  const { path } = await context.params
  return proxy(req, path)
}

export async function POST(req: NextRequest, context: RouteContext) {
  const { path } = await context.params
  return proxy(req, path)
}

export async function PUT(req: NextRequest, context: RouteContext) {
  const { path } = await context.params
  return proxy(req, path)
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  const { path } = await context.params
  return proxy(req, path)
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  const { path } = await context.params
  return proxy(req, path)
}
