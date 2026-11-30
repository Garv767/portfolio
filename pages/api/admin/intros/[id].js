import { neon } from "@neondatabase/serverless";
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
  const { id } = req.query;
  if (!id) {
    return res.status(400).json({ error: "Intro ID is required." });
  }

  const sql = neon(dbUrl);

  if (req.method === "PUT" || req.method === "PATCH") {
    try {
      const {
        slug,
        title,
        company_name,
        s3_key,
        mime_type,
        file_size,
        is_active,
        paired_resume_id,
      } = req.body;

      const existingRows = await sql`
        SELECT * FROM public.intro_videos WHERE id = ${id} LIMIT 1;
      `;
      if (!existingRows || existingRows.length === 0) {
        return res.status(404).json({ error: "Intro video not found." });
      }
      const current = existingRows[0];

      let cleanSlug = current.slug;
      if (slug !== undefined) {
        cleanSlug = normalizeSlug(slug);
        if (!cleanSlug) {
          return res.status(400).json({ error: "Slug cannot be empty." });
        }
        // Verify not taken by another intro
        const slugCheck = await sql`
          SELECT id FROM public.intro_videos WHERE LOWER(slug) = LOWER(${cleanSlug}) AND id != ${id} LIMIT 1;
        `;
        if (slugCheck && slugCheck.length > 0) {
          return res.status(400).json({ error: `The URL slug "${cleanSlug}" is already taken by another intro.` });
        }
      }

      const updatedCompanyName = company_name !== undefined ? company_name.trim() : current.company_name;
      const updatedTitle = title !== undefined && title.trim() ? title.trim() : (updatedCompanyName ? `Video Introduction - ${updatedCompanyName}` : current.title);
      const updatedS3Key = s3_key !== undefined ? s3_key.trim() : current.s3_key;
      const updatedMime = mime_type !== undefined ? mime_type : current.mime_type;
      const updatedFileSize = file_size !== undefined ? BigInt(file_size) : current.file_size;
      const updatedIsActive = is_active !== undefined ? Boolean(is_active) : current.is_active;
      const updatedPairedResume = paired_resume_id !== undefined ? (paired_resume_id || null) : current.paired_resume_id;

      const updated = await sql`
        UPDATE public.intro_videos
        SET 
          slug = ${cleanSlug},
          title = ${updatedTitle},
          company_name = ${updatedCompanyName},
          s3_key = ${updatedS3Key},
          mime_type = ${updatedMime},
          file_size = ${updatedFileSize},
          is_active = ${updatedIsActive},
          paired_resume_id = ${updatedPairedResume},
          updated_at = NOW()
        WHERE id = ${id}
        RETURNING *;
      `;

      return res.json(updated[0]);
    } catch (err) {
      console.error("Admin update intro error:", err);
      return res.status(500).json({ error: err.message });
    }
  }

  if (req.method === "DELETE") {
    try {
      await sql`
        DELETE FROM public.intro_videos WHERE id = ${id};
      `;
      return res.json({ success: true, id });
    } catch (err) {
      console.error("Admin delete intro error:", err);
      return res.status(500).json({ error: err.message });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}

export default requireNeonAuth(handler);
