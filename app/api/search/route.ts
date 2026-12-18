import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q");
  const id = searchParams.get("id");

  const token = process.env.GENIUS_ACCESS_TOKEN;

  if (!token) {
    return NextResponse.json(
      { error: "Genius access token is missing" },
      { status: 500 },
    );
  }

  try {
    if (id) {
      if (!/^\d+$/.test(id)) {
        return NextResponse.json({ error: "Invalid song ID" }, { status: 400 });
      }

      const response = await fetch(`https://api.genius.com/songs/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      if (!response.ok) {
        return NextResponse.json(
          { error: "Failed to fetch song details" },
          { status: response.status },
        );
      }

      const data = await response.json();
      const song = data.response.song;

      return NextResponse.json({
        cover: song.album?.cover_art_url || song.song_art_image_url,
      });
    }

    if (!q) {
      return NextResponse.json(
        { error: "Query parameter is required" },
        { status: 400 },
      );
    }

    const response = await fetch(
      `https://api.genius.com/search?q=${encodeURIComponent(q)}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      },
    );

    if (!response.ok) {
      console.error("Genius API error:", response.status);

      return NextResponse.json(
        { error: "Failed to fetch search results" },
        { status: response.status },
      );
    }

    const data = await response.json();

    const songs = data.response.hits
      .filter(
        (hit: any) =>
          !hit.result.primary_artist.name.toLowerCase().includes("genius"),
      )
      .slice(0, 8)
      .map((hit: any) => ({
        id: hit.result.id,
        title: hit.result.title,
        artist: hit.result.artist_names?.includes(" & ")
          ? hit.result.artist_names
          : hit.result.primary_artist.name,
        cover: hit.result.song_art_image_url,
        artistImage:
          hit.result.primary_artist.image_url ||
          hit.result.primary_artist.header_image_url,
        url: hit.result.url,
      }));

    return NextResponse.json({ songs });
  } catch (error) {
    console.error("Genius API error:", error);

    return NextResponse.json(
      { error: "Failed to fetch Genius data" },
      { status: 500 },
    );
  }
}
