import React, { useState, useEffect } from "react";
import { Container, Row, Col, Card, Button, Badge, Spinner, Alert, Modal, Form, ProgressBar } from "react-bootstrap";
import {
  AiOutlinePlus,
  AiOutlineEdit,
  AiOutlineDelete,
  AiOutlineEye,
  AiOutlineCopy,
  AiOutlineCheck,
  AiOutlineFilePdf,
  AiOutlineVideoCamera,
  AiOutlineLink,
} from "react-icons/ai";
import { FaPlay, FaUpload } from "react-icons/fa";
import axios from "axios";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "/api";

function formatBytes(bytes) {
  if (!bytes || bytes === 0 || bytes === "0") return "0 B";
  const num = typeof bytes === "string" ? parseInt(bytes, 10) : bytes;
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(num) / Math.log(k));
  return parseFloat((num / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

function normalizeSlug(str) {
  return String(str || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function IntroVideoManager() {
  const [intros, setIntros] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState("create"); // 'create' | 'edit'
  const [currentId, setCurrentId] = useState(null);

  // Form state
  const [companyName, setCompanyName] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [s3Key, setS3Key] = useState("");
  const [fileSize, setFileSize] = useState(0);
  const [mimeType, setMimeType] = useState("video/mp4");
  const [pairedResumeId, setPairedResumeId] = useState("");
  const [isActive, setIsActive] = useState(true);

  // File upload state
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Copy indicator
  const [copiedSlug, setCopiedSlug] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");
      const [introsRes, resumesRes] = await Promise.all([
        axios.get(`${API_BASE}/admin/intros`).catch(() => ({ data: [] })),
        axios.get(`${API_BASE}/resumes`).catch(() => ({ data: [] })),
      ]);
      setIntros(Array.isArray(introsRes.data) ? introsRes.data : []);
      setResumes(Array.isArray(resumesRes.data) ? resumesRes.data : []);
    } catch (err) {
      console.error("Error loading intros data:", err);
      setError(err.response?.data?.error || err.message || "Failed to load intro videos.");
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setModalMode("create");
    setCurrentId(null);
    setCompanyName("");
    setTitle("");
    setSlug("");
    setS3Key("");
    setFileSize(0);
    setMimeType("video/mp4");
    setPairedResumeId("");
    setIsActive(true);
    setSelectedFile(null);
    setUploadProgress(0);
    setShowModal(true);
  };

  const openEditModal = (intro) => {
    setModalMode("edit");
    setCurrentId(intro.id);
    setCompanyName(intro.company_name || "");
    setTitle(intro.title || "");
    setSlug(intro.slug || "");
    setS3Key(intro.s3_key || "");
    setFileSize(intro.file_size || 0);
    setMimeType(intro.mime_type || "video/mp4");
    setPairedResumeId(intro.paired_resume_id || "");
    setIsActive(intro.is_active !== undefined ? intro.is_active : true);
    setSelectedFile(null);
    setUploadProgress(0);
    setShowModal(true);
  };

  const handleCompanyNameChange = (val) => {
    setCompanyName(val);
    if (modalMode === "create") {
      const generatedSlug = normalizeSlug(val);
      setSlug(generatedSlug);
      setTitle(val.trim() ? `Video Introduction - ${val.trim()}` : "");
    }
  };

  const handleFileUpload = async () => {
    if (!selectedFile) return;
    try {
      setUploading(true);
      setUploadProgress(0);

      // 1. Get presigned upload URL
      const urlRes = await axios.post(`${API_BASE}/admin/intros/upload-url`, {
        fileName: selectedFile.name,
        contentType: selectedFile.type || "video/mp4",
        slug: slug || "intro",
      });

      const { uploadUrl, s3Key: generatedKey } = urlRes.data;

      // 2. Direct PUT to S3 with progress
      await axios.put(uploadUrl, selectedFile, {
        headers: { "Content-Type": selectedFile.type || "video/mp4" },
        onUploadProgress: (progressEvent) => {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(percent);
        },
      });

      setS3Key(generatedKey);
      setFileSize(selectedFile.size);
      setMimeType(selectedFile.type || "video/mp4");
      setSuccessMsg("Video uploaded successfully to S3!");
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err) {
      console.error("Upload error:", err);
      alert("Failed to upload video to S3: " + (err.response?.data?.error || err.message));
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!companyName.trim()) {
      alert("Company Name is required.");
      return;
    }
    const cleanSlug = normalizeSlug(slug);
    if (!cleanSlug) {
      alert("A valid URL Slug is required.");
      return;
    }
    if (!s3Key.trim()) {
      alert("S3 Key is required. Please upload a video or specify an existing S3 key.");
      return;
    }

    try {
      setSaving(true);
      const payload = {
        company_name: companyName.trim(),
        title: title.trim() || `Video Introduction - ${companyName.trim()}`,
        slug: cleanSlug,
        s3_key: s3Key.trim(),
        mime_type: mimeType,
        file_size: fileSize,
        paired_resume_id: pairedResumeId || null,
        is_active: isActive,
      };

      if (modalMode === "create") {
        const res = await axios.post(`${API_BASE}/admin/intros`, payload);
        setIntros((prev) => [res.data, ...prev]);
        setSuccessMsg(`Created intro video for ${payload.company_name}!`);
      } else {
        const res = await axios.put(`${API_BASE}/admin/intros/${currentId}`, payload);
        setIntros((prev) => prev.map((item) => (item.id === currentId ? { ...item, ...res.data } : item)));
        setSuccessMsg(`Updated intro video for ${payload.company_name}!`);
      }

      setShowModal(false);
      setTimeout(() => setSuccessMsg(""), 4000);
      fetchData(); // refresh full joined data
    } catch (err) {
      console.error("Save error:", err);
      alert("Failed to save intro video: " + (err.response?.data?.error || err.message));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (intro) => {
    if (!window.confirm(`Are you sure you want to delete the intro video for "${intro.company_name}"?`)) {
      return;
    }
    try {
      await axios.delete(`${API_BASE}/admin/intros/${intro.id}`);
      setIntros((prev) => prev.filter((i) => i.id !== intro.id));
      setSuccessMsg(`Deleted intro video for ${intro.company_name}.`);
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err) {
      console.error("Delete error:", err);
      alert("Failed to delete intro: " + (err.response?.data?.error || err.message));
    }
  };

  const handleToggleActive = async (intro) => {
    try {
      const nextActive = !intro.is_active;
      await axios.put(`${API_BASE}/admin/intros/${intro.id}`, { is_active: nextActive });
      setIntros((prev) => prev.map((i) => (i.id === intro.id ? { ...i, is_active: nextActive } : i)));
    } catch (err) {
      alert("Failed to toggle status: " + (err.response?.data?.error || err.message));
    }
  };

  const copyUrl = (introSlug) => {
    const fullUrl = `https://garv.is-a.dev/intro/${introSlug}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedSlug(introSlug);
    setTimeout(() => setCopiedSlug(null), 2500);
  };

  return (
    <Container fluid style={{ padding: "20px 24px", color: "#fff" }}>
      {/* Top Banner */}
      <div
        style={{
          background: "linear-gradient(135deg, rgba(138,43,226,0.15) 0%, rgba(74,0,224,0.15) 100%)",
          border: "1px solid rgba(192, 132, 245, 0.3)",
          borderRadius: "12px",
          padding: "20px 26px",
          marginBottom: "24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div>
          <h4 style={{ margin: "0 0 6px 0", color: "#c084f5", fontWeight: "700" }}>
            <AiOutlineVideoCamera className="me-2" />
            Company Video Introduction Manager
          </h4>
          <p style={{ margin: 0, color: "rgba(255,255,255,0.7)", fontSize: "0.9rem" }}>
            Manage private, stream-only candidate video intros for specific companies with custom URL routing and paired resumes.
          </p>
        </div>

        <Button
          onClick={openCreateModal}
          style={{
            background: "linear-gradient(135deg, #8a2be2 0%, #4a00e0 100%)",
            border: "none",
            fontWeight: "600",
            padding: "8px 18px",
            fontSize: "0.9rem",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            boxShadow: "0 4px 15px rgba(138, 43, 226, 0.35)",
          }}
        >
          <AiOutlinePlus /> New Video Intro
        </Button>
      </div>

      {successMsg && (
        <Alert variant="success" onClose={() => setSuccessMsg("")} dismissible style={{ background: "rgba(16, 185, 129, 0.2)", border: "1px solid #10b981", color: "#a7f3d0" }}>
          {successMsg}
        </Alert>
      )}

      {error && (
        <Alert variant="danger" onClose={() => setError("")} dismissible style={{ background: "rgba(239, 68, 68, 0.2)", border: "1px solid #ef4444", color: "#fca5a5" }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" variant="light" />
          <p className="mt-3 text-muted">Loading video intros...</p>
        </div>
      ) : intros.length === 0 ? (
        <Card
          style={{
            background: "rgba(255, 255, 255, 0.03)",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            borderRadius: "12px",
            padding: "48px 24px",
            textAlign: "center",
          }}
        >
          <AiOutlineVideoCamera size={48} style={{ color: "rgba(255,255,255,0.2)", marginBottom: "16px" }} />
          <h5 style={{ color: "#fff", fontWeight: 600 }}>No Video Introductions Configured</h5>
          <p style={{ color: "rgba(255,255,255,0.6)", fontSize: "0.9rem", maxWidth: "450px", margin: "0 auto 20px" }}>
            Add your first private video introduction for prospective employers with streaming and resume pairing.
          </p>
          <div>
            <Button variant="primary" onClick={openCreateModal} style={{ background: "#623686", borderColor: "#623686" }}>
              <AiOutlinePlus className="me-1" /> Add Intro Video
            </Button>
          </div>
        </Card>
      ) : (
        <Row className="g-4">
          {intros.map((intro) => {
            const hasPairedResume = Boolean(intro.paired_resume_id);
            const pairedResume = resumes.find((r) => r.id === intro.paired_resume_id);
            const resumeTitle = pairedResume?.title || intro.resume_title || intro.paired_resume_id;

            return (
              <Col key={intro.id} md={6} lg={4}>
                <Card
                  style={{
                    background: "rgba(255, 255, 255, 0.04)",
                    border: intro.is_active ? "1px solid rgba(138, 43, 226, 0.35)" : "1px solid rgba(255, 255, 255, 0.08)",
                    borderRadius: "14px",
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                    height: "100%",
                    boxShadow: intro.is_active ? "0 8px 25px rgba(0,0,0,0.5)" : "none",
                  }}
                >
                  <Card.Header
                    style={{
                      background: "rgba(0, 0, 0, 0.25)",
                      borderBottom: "1px solid rgba(255, 255, 255, 0.06)",
                      padding: "14px 18px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span
                        style={{
                          backgroundColor: "rgba(99, 102, 241, 0.2)",
                          border: "1px solid rgba(129, 140, 248, 0.3)",
                          color: "#c7d2fe",
                          fontSize: "12px",
                          fontWeight: 700,
                          padding: "3px 10px",
                          borderRadius: "20px",
                          fontFamily: "monospace",
                        }}
                      >
                        {intro.company_name}
                      </span>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <Badge
                        bg={intro.is_active ? "success" : "secondary"}
                        style={{ cursor: "pointer", fontSize: "11px" }}
                        onClick={() => handleToggleActive(intro)}
                        title="Click to toggle status"
                      >
                        {intro.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </Card.Header>

                  <Card.Body style={{ padding: "18px", flex: 1, display: "flex", flexDirection: "column" }}>
                    <h5 style={{ color: "#fff", fontWeight: 600, fontSize: "1.05rem", marginBottom: "8px" }}>
                      {intro.title || `Video Introduction - ${intro.company_name}`}
                    </h5>

                    {/* URL Link */}
                    <div
                      style={{
                        background: "rgba(0, 0, 0, 0.35)",
                        border: "1px solid rgba(255, 255, 255, 0.08)",
                        borderRadius: "8px",
                        padding: "8px 12px",
                        marginBottom: "14px",
                        fontSize: "0.85rem",
                        fontFamily: "monospace",
                        color: "#6ec6ff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "8px",
                      }}
                    >
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        /intro/{intro.slug}
                      </span>
                      <button
                        onClick={() => copyUrl(intro.slug)}
                        style={{
                          background: "transparent",
                          border: "none",
                          color: copiedSlug === intro.slug ? "#34d399" : "rgba(255,255,255,0.6)",
                          cursor: "pointer",
                          padding: "2px 4px",
                          fontSize: "13px",
                        }}
                        title="Copy full URL"
                      >
                        {copiedSlug === intro.slug ? <AiOutlineCheck /> : <AiOutlineCopy />}
                      </button>
                    </div>

                    {/* Paired Resume Info */}
                    <div style={{ marginBottom: "14px", fontSize: "0.82rem" }}>
                      <span style={{ color: "rgba(255,255,255,0.5)", display: "block", marginBottom: "4px" }}>
                        Paired Resume:
                      </span>
                      {hasPairedResume ? (
                        <div
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            backgroundColor: "rgba(16, 185, 129, 0.12)",
                            border: "1px solid rgba(16, 185, 129, 0.3)",
                            color: "#34d399",
                            padding: "4px 10px",
                            borderRadius: "6px",
                            fontSize: "12px",
                            fontWeight: 600,
                          }}
                        >
                          <AiOutlineFilePdf />
                          <span style={{ maxWidth: "220px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {resumeTitle}
                          </span>
                        </div>
                      ) : (
                        <span style={{ color: "rgba(255,255,255,0.4)", fontStyle: "italic" }}>
                          None (Default /resume)
                        </span>
                      )}
                    </div>

                    {/* S3 Details */}
                    <div style={{ marginTop: "auto", fontSize: "0.75rem", color: "rgba(255,255,255,0.4)" }}>
                      <div>Size: {formatBytes(intro.file_size)}</div>
                      <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        Key: {intro.s3_key}
                      </div>
                    </div>
                  </Card.Body>

                  <Card.Footer
                    style={{
                      background: "rgba(0, 0, 0, 0.25)",
                      borderTop: "1px solid rgba(255, 255, 255, 0.06)",
                      padding: "10px 18px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <a
                      href={`/intro/${intro.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        color: "#c084f5",
                        fontSize: "0.85rem",
                        textDecoration: "none",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        fontWeight: 600,
                      }}
                    >
                      <AiOutlineEye /> View Page
                    </a>

                    <div style={{ display: "flex", gap: "8px" }}>
                      <Button
                        size="sm"
                        variant="outline-primary"
                        onClick={() => openEditModal(intro)}
                        style={{ fontSize: "0.75rem", padding: "3px 9px", borderColor: "rgba(192, 132, 245, 0.4)", color: "#c084f5" }}
                      >
                        <AiOutlineEdit /> Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline-danger"
                        onClick={() => handleDelete(intro)}
                        style={{ fontSize: "0.75rem", padding: "3px 9px" }}
                      >
                        <AiOutlineDelete />
                      </Button>
                    </div>
                  </Card.Footer>
                </Card>
              </Col>
            );
          })}
        </Row>
      )}

      {/* Create / Edit Modal */}
      <Modal
        show={showModal}
        onHide={() => !saving && !uploading && setShowModal(false)}
        centered
        size="lg"
        contentClassName="bg-dark text-light"
        style={{ backdropFilter: "blur(5px)" }}
      >
        <Modal.Header closeButton closeVariant="white" style={{ borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
          <Modal.Title style={{ color: "#c084f5", fontSize: "1.2rem", fontWeight: 700 }}>
            {modalMode === "create" ? "Add New Video Introduction" : `Edit Intro — ${companyName}`}
          </Modal.Title>
        </Modal.Header>

        <Form onSubmit={handleSubmit}>
          <Modal.Body style={{ maxHeight: "75vh", overflowY: "auto", padding: "24px" }}>
            <Row className="mb-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label style={{ fontSize: "0.85rem", fontWeight: 600, color: "rgba(255,255,255,0.8)" }}>
                    Target Company Name *
                  </Form.Label>
                  <Form.Control
                    type="text"
                    value={companyName}
                    onChange={(e) => handleCompanyNameChange(e.target.value)}
                    placeholder="e.g. WorkReady Labs"
                    required
                    style={{ background: "rgba(255,255,255,0.06)", borderColor: "rgba(255,255,255,0.15)", color: "#fff" }}
                  />
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label style={{ fontSize: "0.85rem", fontWeight: 600, color: "rgba(255,255,255,0.8)" }}>
                    Exact URL Slug *
                  </Form.Label>
                  <Form.Control
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(normalizeSlug(e.target.value))}
                    placeholder="e.g. workready-labs"
                    required
                    style={{ background: "rgba(255,255,255,0.06)", borderColor: "rgba(255,255,255,0.15)", color: "#6ec6ff", fontFamily: "monospace" }}
                  />
                  <Form.Text style={{ color: "rgba(255,255,255,0.5)", fontSize: "0.75rem" }}>
                    Public Link: https://garv.is-a.dev/intro/{slug || "..."}
                  </Form.Text>
                </Form.Group>
              </Col>
            </Row>

            <Form.Group className="mb-3">
              <Form.Label style={{ fontSize: "0.85rem", fontWeight: 600, color: "rgba(255,255,255,0.8)" }}>
                Video Title Heading
              </Form.Label>
              <Form.Control
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Video Introduction - WorkReady Labs"
                style={{ background: "rgba(255,255,255,0.06)", borderColor: "rgba(255,255,255,0.15)", color: "#fff" }}
              />
            </Form.Group>

            {/* Paired Resume Selection */}
            <Form.Group className="mb-4">
              <Form.Label style={{ fontSize: "0.85rem", fontWeight: 600, color: "rgba(255,255,255,0.8)" }}>
                Pair Tailored Resume
              </Form.Label>
              <Form.Select
                value={pairedResumeId}
                onChange={(e) => setPairedResumeId(e.target.value)}
                style={{ background: "rgba(255,255,255,0.06)", borderColor: "rgba(255,255,255,0.15)", color: "#fff" }}
              >
                <option value="" style={{ background: "#1a162b", color: "#fff" }}>
                  -- None (Viewer links to default /resume) --
                </option>
                {resumes.map((r) => (
                  <option key={r.id} value={r.id} style={{ background: "#1a162b", color: "#fff" }}>
                    {r.title} {r.target_company ? `(${r.target_company})` : ""} {r.is_published ? "★ Published" : ""}
                  </option>
                ))}
              </Form.Select>
              <Form.Text style={{ color: "rgba(255,255,255,0.5)", fontSize: "0.75rem" }}>
                When paired, clicking &quot;View Resume&quot; under the video will directly open this tailored resume!
              </Form.Text>
            </Form.Group>

            {/* Video File / S3 Key Section */}
            <div
              style={{
                background: "rgba(0, 0, 0, 0.25)",
                border: "1px solid rgba(255, 255, 255, 0.08)",
                borderRadius: "10px",
                padding: "16px",
                marginBottom: "20px",
              }}
            >
              <h6 style={{ color: "#c084f5", fontWeight: 600, marginBottom: "12px", fontSize: "0.9rem" }}>
                <FaUpload className="me-2" /> Video File & S3 Storage
              </h6>

              <Form.Group className="mb-3">
                <Form.Label style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.7)" }}>
                  Upload Video File directly to Neon S3 (MP4)
                </Form.Label>
                <div style={{ display: "flex", gap: "10px" }}>
                  <Form.Control
                    type="file"
                    accept="video/mp4,video/*"
                    onChange={(e) => setSelectedFile(e.target.files[0] || null)}
                    disabled={uploading}
                    style={{ background: "rgba(255,255,255,0.06)", borderColor: "rgba(255,255,255,0.15)", color: "#fff", fontSize: "0.85rem" }}
                  />
                  <Button
                    variant="outline-info"
                    onClick={handleFileUpload}
                    disabled={!selectedFile || uploading}
                    style={{ whiteSpace: "nowrap", fontSize: "0.85rem" }}
                  >
                    {uploading ? <Spinner size="sm" animation="border" /> : "Upload to S3"}
                  </Button>
                </div>
                {uploading && (
                  <div className="mt-2">
                    <ProgressBar now={uploadProgress} label={`${uploadProgress}%`} variant="info" animated />
                  </div>
                )}
              </Form.Group>

              <Form.Group>
                <Form.Label style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.7)" }}>
                  S3 Storage Key *
                </Form.Label>
                <Form.Control
                  type="text"
                  value={s3Key}
                  onChange={(e) => setS3Key(e.target.value)}
                  placeholder="e.g. intros/workready-labs.mp4"
                  required
                  style={{ background: "rgba(255,255,255,0.06)", borderColor: "rgba(255,255,255,0.15)", color: "#fff", fontFamily: "monospace", fontSize: "0.85rem" }}
                />
              </Form.Group>
            </div>

            <Form.Check
              type="switch"
              id="intro-is-active-switch"
              label="Active (Live & Streamable)"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              style={{ color: "#fff", fontWeight: 600, fontSize: "0.9rem" }}
            />
          </Modal.Body>

          <Modal.Footer style={{ borderTop: "1px solid rgba(255,255,255,0.1)" }}>
            <Button variant="secondary" onClick={() => setShowModal(false)} disabled={saving || uploading}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving || uploading}
              style={{
                background: "linear-gradient(135deg, #8a2be2 0%, #4a00e0 100%)",
                border: "none",
                fontWeight: 600,
                minWidth: "120px",
              }}
            >
              {saving ? <Spinner size="sm" animation="border" /> : modalMode === "create" ? "Create Intro" : "Save Changes"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
}
