import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { site } from "@/content/site";

/**
 * Share card (CLAUDE.md 11): the opening frame of the site, with the name,
 * role and availability line (still rendered by scripts/render-poster.mjs).
 * Rendered on request, then cached: the URL Next.js puts in the og:image tag
 * carries a content hash, so the response can be cached as immutable. Fonts:
 * scripts/fonts/build_og_fonts.py.
 */

export const alt = `${site.name}: ${site.role}, Sydney`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const C = {
  graphite: "#07080a",
  bone: "#f2f3f1",
  concrete: "#a3aab4",
  brass: "#e6b866",
};

export default async function OpengraphImage() {
  const [archivo, mono, still] = await Promise.all([
    readFile(join(process.cwd(), "src/assets/og/archivo-800-expanded.ttf")),
    readFile(join(process.cwd(), "src/assets/og/jetbrains-mono-500.ttf")),
    readFile(join(process.cwd(), "src/assets/og/gearbox.jpg"), "base64"),
  ]);
  const [first = "", ...rest] = site.name.split(" ");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: "64px 72px",
          background: C.graphite,
          position: "relative",
          color: C.bone,
          fontFamily: "Mono",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser */}
        <img src={`data:image/jpeg;base64,${still}`} alt="" width={size.width} height={size.height} style={{ position: "absolute", top: 0, left: 0 }} />
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: size.width,
            height: size.height,
            background: "linear-gradient(90deg, rgba(7,8,10,0.92) 25%, rgba(7,8,10,0) 70%)",
          }}
        />
        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between" }}>
          <div style={{ display: "flex", fontSize: 20, color: C.concrete }}>
            {site.tagline}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontFamily: "Archivo", fontSize: 84, lineHeight: 1, letterSpacing: -3, color: C.bone }}>{first}</div>
            <div style={{ fontFamily: "Archivo", fontSize: 84, lineHeight: 1, letterSpacing: -3, color: C.bone }}>{rest.join(" ")}</div>
            <div style={{ display: "flex", marginTop: 28, fontSize: 30, color: C.brass }}>{site.role}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", fontSize: 20, color: C.concrete }}>
            <div style={{ width: 12, height: 12, borderRadius: 6, background: C.brass, marginRight: 14 }} />
            {site.availability}
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=31536000, immutable" },
      fonts: [
        { name: "Archivo", data: archivo, weight: 800, style: "normal" },
        { name: "Mono", data: mono, weight: 500, style: "normal" },
      ],
    },
  );
}
