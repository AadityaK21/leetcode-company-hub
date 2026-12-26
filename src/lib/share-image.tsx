import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

export const SHARE_SIZE = { width: 1200, height: 630 };

const asset = (name: string) => readFile(path.join(process.cwd(), "src", "assets", name));

/** The picture shown when a page is shared: our photo, a big title, one line under it. */
export async function shareImage(title: string, line: string, logo?: Buffer | null) {
  const [font, photo] = await Promise.all([asset("archivo-medium.ttf"), asset("share.jpg")]);
  const src = (data: Buffer, type: string) => `data:${type};base64,${data.toString("base64")}`;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          color: "#f5f2e9",
          backgroundColor: "#0c1412",
          fontFamily: "Archivo",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn into a picture, not a page */}
        <img alt="" src={src(photo, "image/jpeg")} width={1200} height={630} style={{ position: "absolute", top: 0, left: 0 }} />
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: 1200,
            height: 630,
            backgroundImage: "linear-gradient(90deg, rgba(0,0,0,0.6), rgba(0,0,0,0.12))",
          }}
        />
        <div style={{ display: "flex", flexDirection: "column" }}>
          {logo && (
            // eslint-disable-next-line @next/next/no-img-element -- as above
            <img
              alt=""
              src={src(logo, "image/png")}
              width={84}
              height={84}
              style={{ borderRadius: 14, backgroundColor: "#fff", padding: 9, marginBottom: 32 }}
            />
          )}
          <div
            style={{
              display: "flex",
              fontSize: title.length > 38 ? 78 : 104,
              lineHeight: 0.98,
              letterSpacing: "-0.04em",
              maxWidth: 980,
            }}
          >
            {title}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", fontSize: 32 }}>
          <div style={{ display: "flex", maxWidth: 760, lineHeight: 1.25 }}>{line}</div>
          <div style={{ display: "flex", opacity: 0.85 }}>companyhub.fun</div>
        </div>
      </div>
    ),
    { ...SHARE_SIZE, fonts: [{ name: "Archivo", data: font, weight: 500, style: "normal" }] }
  );
}
