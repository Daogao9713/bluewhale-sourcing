import { NextResponse } from "next/server";
import { publicProductLinks, publicProducts } from "@/lib/products/server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const data =
      url.searchParams.get("view") === "links"
        ? await publicProductLinks()
        : await publicProducts(url.searchParams.get("featured") === "1");
    return NextResponse.json({ success: true, products: data }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Product catalog unavailable",
      },
      { status: 500 }
    );
  }
}
