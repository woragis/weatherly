import { NextRequest, NextResponse } from "next/server";
import { fetchGeocode, REVALIDATE_SECONDS } from "@/lib/open-weather";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";

  if (q.length < 2) {
    return NextResponse.json(
      { error: "Informe pelo menos 2 caracteres (q)." },
      { status: 400 }
    );
  }

  try {
    // o provedor devolve a mesma cidade mais de uma vez
    const results = [...new Map((await fetchGeocode(q)).map((r) => [r.label, r])).values()];
    return NextResponse.json(
      { results },
      {
        headers: {
          "Cache-Control": `s-maxage=${REVALIDATE_SECONDS}, stale-while-revalidate`,
        },
      }
    );
  } catch (err) {
    console.error("[api/geocode]", err);
    const message =
      err instanceof Error && err.message.includes("OPENWEATHERMAP_API_KEY")
        ? "API key do OpenWeatherMap não configurada."
        : "Não foi possível buscar cidades.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
