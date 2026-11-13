import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
export async function GET() {
  try {
    return new NextResponse(
      await readFile(
        path.join(process.cwd(), "docs/openapi/mobile-api.yaml"),
        "utf8",
      ),
      {
        headers: {
          "content-type": "application/yaml; charset=utf-8",
          "cache-control": "no-store",
        },
      },
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "DOCS_NOT_FOUND",
          message: "OpenAPI specification unavailable.",
        },
      },
      { status: 404 },
    );
  }
}
