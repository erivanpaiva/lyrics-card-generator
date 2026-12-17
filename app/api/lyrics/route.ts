import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const title = searchParams.get("title");
  const artist = searchParams.get("artist");

  if (!title || !artist) {
    return NextResponse.json(
      { error: "Title and artist are required" },
      { status: 400 },
    );
  }

  try {
    const params = new URLSearchParams({
      track_name: title,
      artist_name: artist,
    });

    const response = await fetch(
      `https://lrclib.net/api/search?${params.toString()}`,
      {
        headers: {
          "User-Agent": "LyricsCardGenerator/1.0",
        },
        cache: "no-store",
      },
    );

    if (!response.ok) {
      return NextResponse.json(
        { error: "Failed to fetch lyrics" },
        { status: response.status },
      );
    }

    const results = await response.json();

    const match = results.find((song: { plainLyrics?: string | null }) =>
      song.plainLyrics?.trim(),
    );

    if (!match) {
      return NextResponse.json({ error: "Lyrics not found" }, { status: 404 });
    }

    return NextResponse.json({ lyrics: match.plainLyrics });
  } catch (error) {
    console.error("LRCLIB error:", error);

    return NextResponse.json(
      { error: "Failed to fetch lyrics" },
      { status: 500 },
    );
  }
}
