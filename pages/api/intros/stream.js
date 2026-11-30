import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { neon } from "@neondatabase/serverless";

const s3 = new S3Client({
  endpoint: process.env.AWS_ENDPOINT_URL_S3,
  region: process.env.AWS_REGION || "us-east-2",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
  },
  forcePathStyle: true,
});

const BUCKET = process.env.NEON_S3_BUCKET_NAME || "resume-storage";
const dbUrl = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL;

// Initial preload chunk size: 8 MB (~8.5 seconds of 1080p stream for instant buffering runway)
const INITIAL_PRELOAD_CHUNK_SIZE = 8 * 1024 * 1024;
// Subsequent chunk size: 5 MB (~5.3 seconds of stream per range request)
const DEFAULT_CHUNK_SIZE = 5 * 1024 * 1024;

export const config = {
  api: {
    responseLimit: false,
  },
};

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { slug } = req.query;
  if (!slug || typeof slug !== "string") {
    return res.status(404).json({ error: "Video not found" });
  }

  try {
    const sql = neon(dbUrl);
    const rows = await sql`
      SELECT id, slug, title, company_name, s3_key, mime_type, file_size
      FROM public.intro_videos
      WHERE (LOWER(slug) = LOWER(${slug.trim()}) OR (slug = 'workready-labs' AND LOWER(${slug.trim()}) = 'workread-labs')) AND is_active = true
      LIMIT 1;
    `;

    if (!rows || rows.length === 0) {
      // Do NOT list available videos or provide hints
      return res.status(404).json({ error: "Video not found" });
    }

    const video = rows[0];
    const totalSize = parseInt(video.file_size, 10);
    const mimeType = video.mime_type || "video/mp4";

    // Handle HEAD request for player metadata inspection
    if (req.method === "HEAD") {
      res.writeHead(200, {
        "Accept-Ranges": "bytes",
        "Content-Length": totalSize,
        "Content-Type": mimeType,
        "Content-Disposition": "inline",
        "Cache-Control": "public, max-age=3600, s-maxage=86400",
      });
      return res.end();
    }

    // Handle Range request
    const rangeHeader = req.headers.range;
    let start = 0;
    let effectiveChunkSize = INITIAL_PRELOAD_CHUNK_SIZE;
    let end = Math.min(effectiveChunkSize - 1, totalSize - 1);

    if (rangeHeader) {
      const parts = rangeHeader.replace(/bytes=/, "").split("-");
      const parsedStart = parseInt(parts[0], 10);
      if (!isNaN(parsedStart)) {
        start = parsedStart;
      }
      effectiveChunkSize = start === 0 ? INITIAL_PRELOAD_CHUNK_SIZE : DEFAULT_CHUNK_SIZE;
      if (parts[1]) {
        const parsedEnd = parseInt(parts[1], 10);
        if (!isNaN(parsedEnd)) {
          // Cap chunk size to effectiveChunkSize
          end = Math.min(parsedEnd, start + effectiveChunkSize - 1, totalSize - 1);
        }
      } else {
        end = Math.min(start + effectiveChunkSize - 1, totalSize - 1);
      }
    }

    if (start >= totalSize) {
      res.writeHead(416, {
        "Content-Range": `bytes */${totalSize}`,
      });
      return res.end();
    }

    const contentLength = end - start + 1;

    const s3Cmd = new GetObjectCommand({
      Bucket: BUCKET,
      Key: video.s3_key,
      Range: `bytes=${start}-${end}`,
    });

    const s3Res = await s3.send(s3Cmd);

    res.writeHead(206, {
      "Content-Range": `bytes ${start}-${end}/${totalSize}`,
      "Accept-Ranges": "bytes",
      "Content-Length": contentLength,
      "Content-Type": mimeType,
      "Content-Disposition": "inline",
      "Cache-Control": "public, max-age=31536000, immutable",
    });

    s3Res.Body.pipe(res);
  } catch (err) {
    console.error("Video stream error:", err);
    if (!res.headersSent) {
      res.status(500).json({ error: "Failed to stream video: " + err.message });
    }
  }
}
