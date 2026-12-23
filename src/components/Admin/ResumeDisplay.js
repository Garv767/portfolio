import React, { useState, useEffect } from "react";
import { Container, Row, Col, Card, Button, Badge, Spinner, Alert, Modal, Form } from "react-bootstrap";
import { 
  AiOutlineCheckCircle, 
  AiOutlineEdit, 
  AiOutlineEye, 
  AiOutlineDelete, 
  AiOutlineFileText,
  AiOutlineTag,
  AiOutlineBank,
  AiOutlineIdcard,
  AiOutlineShareAlt,
  AiOutlineCheck,
  AiOutlineLink
} from "react-icons/ai";
import axios from "axios";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "/api";

function ResumeDisplay({ onOpenStudioWithResume, onSwitchToStudio }) {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [publishingId, setPublishingId] = useState(null);
  const [previewPdfUrl, setPreviewPdfUrl] = useState(null);
  const [previewTitle, setPreviewTitle] = useState("");
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // Metadata edit modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingResume, setEditingResume] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editCompany, setEditCompany] = useState("");
  const [editRole, setEditRole] = useState("");
  const [savingMeta, setSavingMeta] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const getDirectResumeUrl = (resume) => {
    const safeTitle = (resume.title || "Garv_Rahut_Resume")
      .replace(/\.tex$/i, "")
      .replace(/[^a-zA-Z0-9_\-]/g, "_");
    const origin = typeof window !== "undefined" ? window.location.origin : "https://garv.is-a.dev";
    return `${origin}/resumes/${encodeURIComponent(safeTitle)}.pdf`;
  };

  const handleCopyShareLink = (resume) => {
    const url = getDirectResumeUrl(resume);
    navigator.clipboard.writeText(url);
    setCopiedId(resume.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  useEffect(() => {
    fetchResumes();
  }, []);

  const fetchResumes = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await axios.get(`${API_BASE}/resumes`);
      setResumes(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Error fetching resumes:", err);
      setError(err.response?.data?.error || err.message || "Failed to load saved resumes.");
    } finally {
      setLoading(false);
    }
  };

  const handleSetPublished = async (resumeId) => {
    try {
      setPublishingId(resumeId);
      await axios.post(`${API_BASE}/resumes/publish`, { resumeId });
      // Optimistically update local state
      setResumes((prev) =>
        prev.map((r) => ({
          ...r,
          is_published: r.id === resumeId,
        }))
      );
    } catch (err) {
      alert("Failed to publish resume: " + (err.response?.data?.error || err.message));
    } finally {
      setPublishingId(null);
    }
  };

  const handleDelete = async (resumeId) => {
    if (!window.confirm("Are you sure you want to delete this saved resume?")) return;
    try {
      await axios.delete(`${API_BASE}/resumes/${resumeId}`);
      setResumes((prev) => prev.filter((r) => r.id !== resumeId));
    } catch (err) {
      alert("Failed to delete resume: " + (err.response?.data?.error || err.message));
    }
  };

  const handlePreview = (resume) => {
    setPreviewTitle(resume.title || "Resume Preview");
    // If it's the published resume, preview through the compiled endpoint or fetch .tex and compile
    setPreviewPdfUrl(`/api/resumes/published-pdf?t=${Date.now()}`);
    setShowPreviewModal(true);
  };

  const handleOpenEditMeta = (resume) => {
    setEditingResume(resume);
    setEditTitle(resume.title || "");
    setEditCompany(resume.target_company || "");
    setEditRole(resume.target_role || "");
    setShowEditModal(true);
  };

  const handleSaveMeta = async (e) => {
    e.preventDefault();
    if (!editingResume) return;
    try {
      setSavingMeta(true);
      const res = await axios.put(`${API_BASE}/resumes/${editingResume.id}`, {
        title: editTitle.trim(),
        target_company: editCompany.trim(),
        target_role: editRole.trim(),
      });
      // Optimistically update local resumes array
      setResumes((prev) =>
        prev.map((r) => (r.id === editingResume.id ? { ...r, ...res.data } : r))
      );
      setShowEditModal(false);
    } catch (err) {
      alert("Failed to update resume details: " + (err.response?.data?.error || err.message));
    } finally {
      setSavingMeta(false);
    }
  };

  return (
    <Container fluid style={{ padding: "20px 24px", color: "#fff" }}>
      {/* Top Banner */}
      <div 
        style={{
          background: "linear-gradient(135deg, rgba(138,43,226,0.15) 0%, rgba(74,0,224,0.15) 100%)",
          border: "1px solid rgba(192, 132, 245, 0.3)",
          borderRadius: "12px",
          padding: "18px 24px",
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
            Public Resume Display Selection
          </h4>
          <p style={{ margin: 0, color: "rgba(255,255,255,0.7)", fontSize: "0.9rem" }}>
            Select which saved LaTeX resume is actively compiled and presented to visitors on your public{" "}
            <a href="/resume" target="_blank" rel="noreferrer" style={{ color: "#6ec6ff", textDecoration: "underline" }}>
              /resume
            </a>{" "}
            page.
          </p>
        </div>
      </div>

      {error && (
        <Alert variant="danger" onClose={() => setError("")} dismissible>
          {error}
        </Alert>
      )}

      {loading ? (
        <div style={{ textAlign: "center", padding: "60px 0" }}>
          <Spinner animation="border" variant="primary" />
          <p style={{ color: "#c084f5", marginTop: "14px" }}>Loading saved resumes...</p>
        </div>
      ) : resumes.length === 0 ? (
        <div 
          style={{
            textAlign: "center",
            padding: "50px 20px",
            background: "rgba(255,255,255,0.02)",
            borderRadius: "12px",
            border: "1px dashed rgba(192, 132, 245, 0.3)",
          }}
        >
          <AiOutlineFileText size={48} style={{ color: "#c084f5", marginBottom: "16px", opacity: 0.8 }} />
          <h5>No Saved Resumes Found</h5>
          <p style={{ color: "rgba(255,255,255,0.6)", maxWidth: "500px", margin: "0 auto 20px auto", fontSize: "0.9rem" }}>
            You haven't saved any resumes to Neon database yet. Go to the AI Resume Studio to generate or edit a resume and save it!
          </p>
          {onSwitchToStudio && (
            <Button
              variant="primary"
              onClick={onSwitchToStudio}
              style={{
                background: "linear-gradient(135deg, #8a2be2 0%, #4a00e0 100%)",
                border: "none",
                fontWeight: "600",
              }}
            >
              Go to AI Resume Studio
            </Button>
          )}
        </div>
      ) : (
        <Row className="g-3">
          {resumes.map((resume) => {
            const isPub = !!resume.is_published;
            const isPublishing = publishingId === resume.id;

            return (
              <Col md={6} lg={4} key={resume.id}>
                <Card
                  style={{
                    background: isPub 
                      ? "linear-gradient(180deg, rgba(40, 167, 69, 0.12) 0%, rgba(17, 10, 26, 0.95) 100%)" 
                      : "rgba(255,255,255,0.03)",
                    border: isPub 
                      ? "2px solid #28a745" 
                      : "1px solid rgba(192, 132, 245, 0.25)",
                    borderRadius: "10px",
                    color: "#fff",
                    boxShadow: isPub ? "0 4px 20px rgba(40,167,69,0.25)" : "none",
                    transition: "all 0.2s ease",
                  }}
                >
                  <Card.Body style={{ padding: "18px" }}>
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <h5 
                        style={{ 
                          fontSize: "1.05rem", 
                          fontWeight: "700", 
                          margin: 0, 
                          color: isPub ? "#6fcf97" : "#fff",
                          wordBreak: "break-all"
                        }}
                      >
                        {resume.title}
                      </h5>
                      {isPub ? (
                        <Badge bg="success" style={{ fontSize: "0.75rem", padding: "4px 8px" }}>
                          <AiOutlineCheckCircle className="me-1" /> ACTIVE PUBLIC
                        </Badge>
                      ) : (
                        <Badge bg="secondary" style={{ fontSize: "0.75rem", padding: "4px 8px", background: "rgba(108,117,125,0.4)" }}>
                          Draft
                        </Badge>
                      )}
                    </div>

                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "12px", alignItems: "center" }}>
                      {resume.target_company ? (
                        <Badge
                          bg="info"
                          onClick={() => handleOpenEditMeta(resume)}
                          style={{
                            cursor: "pointer",
                            fontSize: "0.75rem",
                            background: "rgba(13,202,240,0.2)",
                            border: "1px solid #0dcaf0",
                            padding: "4px 8px",
                          }}
                          title="Click to edit company"
                        >
                          🏢 {resume.target_company}
                        </Badge>
                      ) : (
                        <Badge
                          onClick={() => handleOpenEditMeta(resume)}
                          style={{
                            cursor: "pointer",
                            fontSize: "0.72rem",
                            background: "rgba(255,255,255,0.06)",
                            border: "1px dashed rgba(13,202,240,0.5)",
                            color: "#6ec6ff",
                            padding: "4px 8px",
                          }}
                          title="Click to assign target company"
                        >
                          + Assign Company
                        </Badge>
                      )}

                      {resume.target_role ? (
                        <Badge
                          bg="secondary"
                          onClick={() => handleOpenEditMeta(resume)}
                          style={{
                            cursor: "pointer",
                            fontSize: "0.75rem",
                            background: "rgba(255,255,255,0.12)",
                            padding: "4px 8px",
                          }}
                          title="Click to edit role"
                        >
                          💼 {resume.target_role}
                        </Badge>
                      ) : (
                        <Badge
                          onClick={() => handleOpenEditMeta(resume)}
                          style={{
                            cursor: "pointer",
                            fontSize: "0.72rem",
                            background: "rgba(255,255,255,0.06)",
                            border: "1px dashed rgba(255,255,255,0.3)",
                            color: "rgba(255,255,255,0.6)",
                            padding: "4px 8px",
                          }}
                          title="Click to assign job role"
                        >
                          + Assign Role
                        </Badge>
                      )}

                      {resume.template_name && (
                        <Badge bg="dark" style={{ fontSize: "0.72rem", border: "1px solid rgba(192,132,245,0.4)", color: "#c084f5", padding: "4px 8px" }}>
                          {resume.template_name}
                        </Badge>
                      )}
                    </div>

                    <div style={{ fontSize: "0.75rem", color: "rgba(255,255,255,0.45)", marginBottom: "16px" }}>
                      Last updated: {resume.updated_at ? new Date(resume.updated_at).toLocaleString() : "Recently"}
                    </div>

                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      <Button
                        variant={copiedId === resume.id ? "success" : "outline-light"}
                        size="sm"
                        onClick={() => handleCopyShareLink(resume)}
                        style={{
                          fontSize: "0.8rem",
                          borderColor: copiedId === resume.id ? "#28a745" : "rgba(255,255,255,0.25)",
                          fontWeight: "600",
                        }}
                        title={`Copy direct link: ${getDirectResumeUrl(resume)}`}
                      >
                        {copiedId === resume.id ? (
                          <>
                            <AiOutlineCheck className="me-1" /> Copied!
                          </>
                        ) : (
                          <>
                            <AiOutlineShareAlt className="me-1" /> Share Link
                          </>
                        )}
                      </Button>

                      <Button
                        as="a"
                        href={getDirectResumeUrl(resume)}
                        target="_blank"
                        rel="noopener noreferrer"
                        variant="outline-secondary"
                        size="sm"
                        style={{ fontSize: "0.8rem", borderColor: "rgba(255,255,255,0.2)", color: "#6ec6ff" }}
                        title="Open direct resume link"
                      >
                        <AiOutlineLink />
                      </Button>

                      <Button
                        variant="outline-info"
                        size="sm"
                        onClick={() => handleOpenEditMeta(resume)}
                        style={{ fontSize: "0.8rem", borderColor: "rgba(13,202,240,0.5)", color: "#0dcaf0", fontWeight: "600" }}
                        title="Assign or edit target company and role"
                      >
                        <AiOutlineTag className="me-1" /> Assign / Edit Role
                      </Button>

                      {isPub ? (
                        <Button
                          variant="success"
                          size="sm"
                          disabled
                          style={{ flex: 1, fontWeight: "600", fontSize: "0.8rem", opacity: 0.9 }}
                        >
                          <AiOutlineCheckCircle className="me-1" /> Currently Displayed
                        </Button>
                      ) : (
                        <Button
                          variant="outline-success"
                          size="sm"
                          disabled={isPublishing}
                          onClick={() => handleSetPublished(resume.id)}
                          style={{ flex: 1, fontWeight: "600", fontSize: "0.8rem" }}
                        >
                          {isPublishing ? (
                            <>
                              <Spinner animation="border" size="sm" className="me-1" /> Setting...
                            </>
                          ) : (
                            "Set as Public Resume"
                          )}
                        </Button>
                      )}

                      {onOpenStudioWithResume && (
                        <Button
                          variant="outline-primary"
                          size="sm"
                          onClick={() => onOpenStudioWithResume(resume.id)}
                          style={{ fontSize: "0.8rem", borderColor: "rgba(192,132,245,0.5)", color: "#c084f5" }}
                          title="Open in AI Resume Studio to edit"
                        >
                          <AiOutlineEdit /> Edit LaTeX
                        </Button>
                      )}

                      <Button
                        variant="outline-danger"
                        size="sm"
                        onClick={() => handleDelete(resume.id)}
                        style={{ fontSize: "0.8rem" }}
                        title="Delete resume"
                      >
                        <AiOutlineDelete />
                      </Button>
                    </div>
                  </Card.Body>
                </Card>
              </Col>
            );
          })}
        </Row>
      )}

      {/* PDF Preview Modal */}
      <Modal 
        show={showPreviewModal} 
        onHide={() => setShowPreviewModal(false)}
        size="lg"
        centered
        contentClassName="bg-dark text-white"
        style={{ border: "1px solid rgba(192,132,245,0.3)" }}
      >
        <Modal.Header closeButton closeVariant="white" style={{ borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
          <Modal.Title style={{ fontSize: "1rem", color: "#c084f5" }}>
            {previewTitle}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ height: "75vh", padding: 0 }}>
          {previewPdfUrl && (
            <iframe
              src={previewPdfUrl}
              title="PDF Preview"
              width="100%"
              height="100%"
              style={{ border: "none" }}
            />
          )}
        </Modal.Body>
      </Modal>

      {/* Assign / Edit Company & Role Metadata Modal */}
      <Modal
        show={showEditModal}
        onHide={() => !savingMeta && setShowEditModal(false)}
        centered
        contentClassName="bg-dark text-white"
        style={{ border: "1px solid rgba(192,132,245,0.3)" }}
      >
        <Modal.Header closeButton closeVariant="white" style={{ borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
          <Modal.Title style={{ fontSize: "1.1rem", color: "#c084f5", fontWeight: 700 }}>
            <AiOutlineTag className="me-2" /> Assign Company & Job Role
          </Modal.Title>
        </Modal.Header>

        <Form onSubmit={handleSaveMeta}>
          <Modal.Body style={{ padding: "24px" }}>
            <Form.Group className="mb-3">
              <Form.Label style={{ fontSize: "0.85rem", fontWeight: 600, color: "rgba(255,255,255,0.8)" }}>
                Resume Title *
              </Form.Label>
              <Form.Control
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder="e.g. Garv_Rahut_Resume_WorkReady_Labs"
                required
                style={{ background: "rgba(255,255,255,0.06)", borderColor: "rgba(255,255,255,0.15)", color: "#fff" }}
              />
              <Form.Text style={{ color: "rgba(255,255,255,0.5)", fontSize: "0.75rem" }}>
                Accessible at: /resumes/{editTitle || "title"}.pdf
              </Form.Text>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label style={{ fontSize: "0.85rem", fontWeight: 600, color: "rgba(255,255,255,0.8)" }}>
                Target Company
              </Form.Label>
              <Form.Control
                type="text"
                value={editCompany}
                onChange={(e) => setEditCompany(e.target.value)}
                placeholder="e.g. WorkReady Labs, Google, Amazon"
                style={{ background: "rgba(255,255,255,0.06)", borderColor: "rgba(255,255,255,0.15)", color: "#fff" }}
              />
              <Form.Text style={{ color: "rgba(255,255,255,0.5)", fontSize: "0.75rem" }}>
                Enables instant company URL matching (e.g. /resumes/{editCompany ? editCompany.toLowerCase().replace(/[^a-z0-9]+/g, "-") : "company"}).
              </Form.Text>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label style={{ fontSize: "0.85rem", fontWeight: 600, color: "rgba(255,255,255,0.8)" }}>
                Target Job Role
              </Form.Label>
              <Form.Control
                type="text"
                value={editRole}
                onChange={(e) => setEditRole(e.target.value)}
                placeholder="e.g. Software Engineering Intern (AI Platform & Systems)"
                style={{ background: "rgba(255,255,255,0.06)", borderColor: "rgba(255,255,255,0.15)", color: "#fff" }}
              />
            </Form.Group>

            <div
              style={{
                background: "rgba(99, 102, 241, 0.1)",
                border: "1px solid rgba(129, 140, 248, 0.25)",
                borderRadius: "8px",
                padding: "10px 14px",
                fontSize: "0.8rem",
                color: "#c7d2fe",
              }}
            >
              💡 <strong>Pro-Tip:</strong> Assigning a company lets you pair this resume directly in <strong>Video Intros</strong>, and makes it available at custom dynamic recruiter URLs!
            </div>
          </Modal.Body>

          <Modal.Footer style={{ borderTop: "1px solid rgba(255,255,255,0.1)" }}>
            <Button variant="secondary" onClick={() => setShowEditModal(false)} disabled={savingMeta}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={savingMeta}
              style={{
                background: "linear-gradient(135deg, #8a2be2 0%, #4a00e0 100%)",
                border: "none",
                fontWeight: 600,
                minWidth: "120px",
              }}
            >
              {savingMeta ? <Spinner size="sm" animation="border" /> : "Save Details"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
}

export default ResumeDisplay;
