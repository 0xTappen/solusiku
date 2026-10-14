import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const { orderId } = await params;

    const payment = await prisma.payment.findUnique({
      where: { orderId },
      include: {
        transaction: {
          include: {
            milestone: true,
            contract: {
              include: {
                project: true,
                talent: {
                  select: { id: true, name: true },
                },
              },
            },
          },
        },
      },
    });

    if (!payment) {
      return NextResponse.json({ error: "Tagihan tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({ success: true, payment });
  } catch (error) {
    console.error("Get payment error:", error);
    return NextResponse.json({ error: "Gagal memuat data pembayaran" }, { status: 500 });
  }
}
