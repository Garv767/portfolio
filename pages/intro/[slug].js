import React from "react";
import Head from "next/head";
import dynamic from "next/dynamic";
import { Container, Row, Col, Button, Card } from "react-bootstrap";
import Particle from "../../src/components/Particle";
import { AiOutlineFilePdf, AiOutlineHome, AiOutlineFundProjectionScreen, AiOutlineLock } from "react-icons/ai";
import { neon } from "@neondatabase/serverless";

const CustomVideoPlayer = dynamic(() => import("../../src/components/IntroVideo/CustomVideoPlayer"), {
  ssr: false,
});

export default function IntroVideoPage({ found, video, requestedSlug }) {
  if (found && video) {
    return (
      <>
        <Head>
          <title>{video.companyName} Intro | Garv Rahut</title>
          <meta
            name="description"
            content={`Private video introduction for ${video.companyName} by Garv Rahut.`}
          />
          <meta name="robots" content="noindex, nofollow" />
        </Head>

        <Container fluid className="resume-section" style={{ minHeight: "100vh", paddingTop: "120px", paddingBottom: "70px" }}>
          <Particle />
          <Container>
            {/* Header info */}
            <Row className="justify-content-center text-center" style={{ marginBottom: "28px" }}>
              <Col lg={10}>
                <div style={{ marginBottom: "12px", display: "flex", justifyContent: "center", gap: "8px", flexWrap: "wrap" }}>
                  <span
                    style={{
                      display: "inline-block",
                      padding: "4px 14px",
                      borderRadius: "50px",
                      backgroundColor: "rgba(99, 102, 241, 0.15)",
                      border: "1px solid rgba(129, 140, 248, 0.35)",
                      color: "#c7d2fe",
                      fontSize: "11px",
                      fontFamily: "monospace",
                      fontWeight: 600,
                      letterSpacing: "1px",
                      textTransform: "uppercase",
                    }}
                  >
                    {video.companyName}
                  </span>
                  <span
                    style={{
                      display: "inline-block",
                      padding: "4px 14px",
                      borderRadius: "50px",
                      backgroundColor: "rgba(16, 185, 129, 0.12)",
                      border: "1px solid rgba(16, 185, 129, 0.3)",
                      color: "#34d399",
                      fontSize: "11px",
                      fontFamily: "monospace",
                      fontWeight: 600,
                      letterSpacing: "1px",
                      textTransform: "uppercase",
                    }}
                  >
                    Candidate Intro Video
                  </span>
                </div>

                <h1 className="project-heading" style={{ fontSize: "2.1rem", marginBottom: "10px" }}>
                  {video.title}
                </h1>
                <p style={{ color: "#94a3b8", fontSize: "14px", maxWidth: "680px", margin: "0 auto" }}>
                  Private screening video recorded specifically for the team at{" "}
                  <strong style={{ color: "#c084f5" }}>{video.companyName}</strong>.
                </p>
              </Col>
            </Row>

            {/* Custom Video Player with streaming only & controls */}
            <Row className="justify-content-center" style={{ marginBottom: "40px" }}>
              <Col lg={11} xl={10}>
                <CustomVideoPlayer
                  src={video.streamUrl}
                  title={video.title}
                  companyName={video.companyName}
                />
              </Col>
            </Row>

            {/* Candidate Card & Direct Portfolio Exploration */}
            <Row className="justify-content-center">
              <Col lg={10} xl={9}>
                <Card
                  style={{
                    backgroundColor: "rgba(10, 10, 18, 0.82)",
                    backdropFilter: "blur(16px)",
                    border: "1px solid rgba(255, 255, 255, 0.1)",
                    borderRadius: "20px",
                    padding: "26px 30px",
                    boxShadow: "0 20px 50px rgba(0, 0, 0, 0.6)",
                    color: "#e2e8f0",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "20px",
                    }}
                  >
                    <div style={{ maxWidth: "560px" }}>
                      <h4 style={{ color: "#ffffff", fontWeight: 700, fontSize: "1.15rem", marginBottom: "6px" }}>
                        Garv Rahut
                      </h4>
                      <p style={{ color: "#c084f5", fontSize: "13px", fontWeight: 600, marginBottom: "8px", fontFamily: "monospace" }}>
                        Full-Stack Developer & AI Systems Engineer
                      </p>
                      <p style={{ color: "#94a3b8", fontSize: "13px", lineHeight: 1.6, margin: 0 }}>
                        Thank you for reviewing my video introduction! Feel free to explore my full interactive portfolio, production projects, and verified resume using the navigation links above or buttons below.
                      </p>
                    </div>

                    <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                      <Button
                        variant="primary"
                        href="/resume"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "8px",
                          padding: "10px 18px",
                          fontSize: "13px",
                          fontWeight: 600,
                        }}
                      >
                        <AiOutlineFilePdf />
                        &nbsp;View Resume
                      </Button>
                      <Button
                        variant="outline-primary"
                        href="/projects"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "8px",
                          padding: "10px 18px",
                          fontSize: "13px",
                          fontWeight: 600,
                        }}
                      >
                        <AiOutlineFundProjectionScreen />
                        &nbsp;Projects
                      </Button>
                    </div>
                  </div>
                </Card>
              </Col>
            </Row>
          </Container>
        </Container>
      </>
    );
  }

  // 404 Private Video Not Found (Exact matching only, strictly NO video list shown)
  return (
    <>
      <Head>
        <title>Private Video Intro | Garv Rahut</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <Container fluid className="resume-section" style={{ minHeight: "85vh", display: "flex", alignItems: "center" }}>
        <Particle />
        <Container>
          <Row className="justify-content-center">
            <Col md={8} lg={6}>
              <Card
                style={{
                  backgroundColor: "rgba(10, 10, 15, 0.88)",
                  backdropFilter: "blur(18px)",
                  border: "1px solid rgba(255, 255, 255, 0.12)",
                  borderRadius: "20px",
                  padding: "36px 30px",
                  boxShadow: "0 20px 60px rgba(0, 0, 0, 0.85)",
                  textAlign: "center",
                  color: "#e2e8f0",
                }}
              >
                <div style={{ marginBottom: "18px" }}>
                  <div
                    style={{
                      width: "56px",
                      height: "56px",
                      margin: "0 auto 14px auto",
                      borderRadius: "50%",
                      backgroundColor: "rgba(244, 63, 94, 0.12)",
                      border: "1px solid rgba(244, 63, 94, 0.3)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#fb7185",
                      fontSize: "24px",
                    }}
                  >
                    <AiOutlineLock />
                  </div>
                  <span
                    style={{
                      display: "inline-block",
                      padding: "4px 14px",
                      borderRadius: "50px",
                      backgroundColor: "rgba(244, 63, 94, 0.12)",
                      border: "1px solid rgba(244, 63, 94, 0.3)",
                      color: "#fb7185",
                      fontSize: "11px",
                      fontFamily: "monospace",
                      fontWeight: 600,
                      letterSpacing: "1px",
                    }}
                  >
                    404 // PRIVATE INTRO NOT FOUND
                  </span>
                </div>

                <h3 style={{ color: "#fff", fontWeight: 700, marginBottom: "12px", fontSize: "1.35rem" }}>
                  Video Introduction Not Found
                </h3>

                <p style={{ color: "#94a3b8", fontSize: "14px", lineHeight: 1.6, marginBottom: "16px" }}>
                  This video introduction link is invalid or has expired. Candidate video introductions are private and company-specific.
                </p>

                <p style={{ color: "#64748b", fontSize: "12px", fontFamily: "monospace", marginBottom: "28px" }}>
                  Please verify the exact URL provided in your application screening invite.
                </p>

                <div
                  style={{
                    borderTop: "1px solid rgba(255, 255, 255, 0.08)",
                    paddingTop: "24px",
                    display: "flex",
                    justifyContent: "center",
                    gap: "12px",
                    flexWrap: "wrap",
                  }}
                >
                  <Button
                    variant="primary"
                    href="/"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      padding: "10px 22px",
                      fontSize: "13px",
                      fontWeight: 600,
                    }}
                  >
                    <AiOutlineHome />
                    &nbsp;Explore Portfolio
                  </Button>
                  <Button
                    variant="outline-primary"
                    href="/resume"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      padding: "10px 22px",
                      fontSize: "13px",
                      fontWeight: 600,
                    }}
                  >
                    <AiOutlineFilePdf />
                    &nbsp;View Resume
                  </Button>
                </div>
              </Card>
            </Col>
          </Row>
        </Container>
      </Container>
    </>
  );
}

export async function getServerSideProps(context) {
  const { slug } = context.params;
  const dbUrl = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL;

  if (!slug || typeof slug !== "string") {
    if (context.res) context.res.statusCode = 404;
    return {
      props: { found: false, requestedSlug: "" },
    };
  }

  try {
    const sql = neon(dbUrl);
    // STRICT EXACT MATCH ONLY — no fuzzy matching, no listings
    const rows = await sql`
      SELECT id, slug, title, company_name, file_size
      FROM public.intro_videos
      WHERE LOWER(slug) = LOWER(${slug.trim()}) AND is_active = true
      LIMIT 1;
    `;

    if (!rows || rows.length === 0) {
      if (context.res) context.res.statusCode = 404;
      return {
        props: {
          found: false,
          requestedSlug: slug,
        },
      };
    }

    const video = rows[0];

    return {
      props: {
        found: true,
        video: {
          id: video.id,
          slug: video.slug,
          title: video.title,
          companyName: video.company_name,
          streamUrl: `/api/intros/stream?slug=${encodeURIComponent(video.slug)}`,
        },
      },
    };
  } catch (err) {
    console.error("Intro video page query error:", err);
    if (context.res) context.res.statusCode = 500;
    return {
      props: {
        found: false,
        requestedSlug: slug || "",
      },
    };
  }
}
