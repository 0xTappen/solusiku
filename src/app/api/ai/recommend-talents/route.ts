import { NextResponse } from "next/server";
import { getRecommendedTalentsForProject } from "@/lib/ai";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { category, skills } = body;

    const recommended = await getRecommendedTalentsForProject(
      category || "Web Development",
      Array.isArray(skills) ? skills : []
    );

    return NextResponse.json({ success: true, talents: recommended });
  } catch (error) {
    console.error("AI recommend error:", error);
    return NextResponse.json(
      { error: "Gagal memuat rekomendasi talenta" },
      { status: 500 }
    );
  }
}
