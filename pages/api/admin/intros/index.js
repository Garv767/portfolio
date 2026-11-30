import { neon } from "@neondatabase/serverless";
import crypto from "crypto";
import { requireNeonAuth } from "../../../../src/utils/neonAuth";

const dbUrl = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL;

function normalizeSlug(str) {
  return String(str || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function handler(req, res) {
  const sql = neon(dbUrl);

  if (req.method === "GET") {
    try {
      const rows = await sql`
        SELECT 
          iv.id,
          iv.slug,
          iv.title,
          iv.company_name,
          iv.s3_key,
          iv.mime_type,
          iv.file_size,
          iv.is_active,
          iv.paired_resume_id,
          iv.created_at,
          iv.updated_at,
          r.title as resume_title,
          r.target_company as resume_company,
          r.target_role as resume_role
        FROM public.intro_videos iv
        LEFT JOIN public.resumes r ON r.id = iv.paired_resume_id
        ORDER BY iv.created_at DESC;
      `;
      return res.json(rows);
    } catch (err) {
      console.error("Admin list intros error:", err);
      return res.status(500).json({ error: err.message });
    }
  }

  if (req.method === "POST") {
    try {
      const {
        slug,
        title,
        company_name,
        s3_key,
        mime_type = "video/mp4",
        file_size = 0,
        is_active = true,
        paired_resume_id = null,
      } = req.body;

      if (!company_name || !company_name.trim()) {
        return res.status(400).json({ error: "Company name is required." });
      }

      const cleanSlug = normalizeSlug(slug || company_name);
      if (!cleanSlug) {
        return res.status(400).json({ error: "A valid URL slug is required." });
      }

      if (!s3_key || !s3_key.trim()) {
        return res.status(400).json({ error: "S3 key for the video is required." });
      }

      // Check if slug is already used
      const existing = await sql`
        SELECT id FROM public.intro_videos WHERE LOWER(slug) = LOWER(${cleanSlug}) LIMIT 1;
      `;
      if (existing && existing.length > 0) {
        return res.status(400).json({ error: `The URL slug "${cleanSlug}" is already in use. Please choose another.` });
      }

      const videoTitle = title?.trim() || `Video Introduction - ${company_name.trim()}`;
      const newId = crypto.randomUUID();

      const inserted = await sql`
        INSERT INTO public.intro_videos (
          id,
          slug,
          title,
          company_name,
          s3_key,
          mime_type,
          file_size,
          is_active,
          paired_resume_id,
          created_at,
          updated_at
        ) VALUES (
          ${newId},
          ${cleanSlug},
          ${videoTitle},
          ${company_name.trim()},
          ${s3_key.trim()},
          ${mime_type},
          ${BigInt(file_size || 0)},
          ${Boolean(is_active)},
          ${paired_resume_id || null},
          NOW(),
          NOW()
        )
        RETURNING *;
      `;

      return res.status(201).json(inserted[0]);
    } catch (err) {
      console.error("Admin create intro error:", err);
      return res.status(500).json({ error: err.message });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}

export default requireNeonAuth(handler);
