import React, { useState, useEffect } from "react";
import { Container, Button, Form, Collapse, Badge } from "react-bootstrap";
import axios from "axios";
import Particle from "../Particle";
import { CgWebsite } from "react-icons/cg";
import { 
  AiOutlineEye, 
  AiOutlineEyeInvisible, 
  AiOutlineSave, 
  AiOutlineLogout, 
  AiOutlineCheck, 
  AiOutlineDown, 
  AiOutlineRight, 
  AiOutlineThunderbolt, 
  AiOutlineAppstore, 
  AiOutlineGlobal,
  AiOutlineVideoCamera
} from "react-icons/ai";
import { useRouter } from "next/router";
import ResumeStudio from "../ResumeBuilder/ResumeStudio";
import ResumeDisplay from "./ResumeDisplay";
import IntroVideoManager from "./IntroVideoManager";
import { formatImageUrl } from "../../utils/imageUrl";

const GITHUB_USERNAME = "garv767";

// Conventional 3x2 dot grid drag handle
const DragHandleIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" style={{ opacity: 0.6 }}>
    <circle cx="5" cy="4" r="1.5" />
    <circle cx="11" cy="4" r="1.5" />
    <circle cx="5" cy="8" r="1.5" />
    <circle cx="11" cy="8" r="1.5" />
    <circle cx="5" cy="12" r="1.5" />
    <circle cx="11" cy="12" r="1.5" />
  </svg>
);

function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("projects"); // 'projects' | 'resume_display' | 'resume_studio'
  const [selectedResumeId, setSelectedResumeId] = useState(null);
  const [repos, setRepos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedRepos, setExpandedRepos] = useState({});
  // Per-repo dirty tracking: { repoName: { field: newValue } }
  const [dirtyState, setDirtyState] = useState({});
  // Per-repo save status: 'idle' | 'saving' | 'saved'
  const [saveStatus, setSaveStatus] = useState({});
  const [orderSaving, setOrderSaving] = useState(false);
  const [orderSaved, setOrderSaved] = useState(false);
  const [orderDirty, setOrderDirty] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const router = useRouter();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const ghRes = await axios.get(
        `https://api.github.com/users/${GITHUB_USERNAME}/repos?per_page=100`
      );
      const ghRepos = ghRes.data;

      const dbRes = await axios
        .get(`/api/projects?t=${Date.now()}`, {
          headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
        })
        .catch(() => ({ data: [] }));
      const dbData = Array.isArray(dbRes.data) ? dbRes.data : [];

      const configMap = new Map();
      dbData.forEach((d) => {
        configMap.set(d.repo_name, d);
        if (d.repo_name) configMap.set(d.repo_name.toLowerCase(), d);
      });

      const merged = ghRepos.map((repo) => {
        const config = configMap.get(repo.name) || configMap.get(repo.name.toLowerCase());
        // Store GitHub's homepage separately so we can always fall back to it
        const gh_homepage = repo.homepage || "";
        const demo_url = config?.demo_url || gh_homepage;
        return {
          repo_name: repo.name,
          display_title: config?.display_title || repo.name,
          custom_description: config?.custom_description || repo.description || "",
          custom_image_url: config?.custom_image_url || "",
          demo_url,
          demo_url_override: config?.demo_url || "", // tracks explicit admin override
          gh_homepage,
          is_visible: config?.is_visible ?? false,
          priority: config?.priority !== undefined && config?.priority !== null ? Number(config.priority) : 999,
          is_fork: repo.fork,
          language: repo.language,
        };
      });

      // Visible items first (by priority), then hidden ones
      const sorted = merged.sort((a, b) => {
        if (a.is_visible !== b.is_visible) return a.is_visible ? -1 : 1;
        return a.priority - b.priority;
      });

      setRepos(sorted);
      setDirtyState({});
      setSaveStatus({});
      setOrderDirty(false);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const toggleExpand = (repoName) => {
    setExpandedRepos((prev) => ({ ...prev, [repoName]: !prev[repoName] }));
  };

  const handleFieldChange = (repoName, field, value) => {
    setRepos((prev) =>
      prev.map((r) => (r.repo_name === repoName ? { ...r, [field]: value } : r))
    );
    setDirtyState((prev) => ({
      ...prev,
      [repoName]: { ...(prev[repoName] || {}), [field]: value },
    }));
    setSaveStatus((prev) => ({ ...prev, [repoName]: "idle" }));
  };

  const handleResetDemoUrl = (repoName) => {
    // Clear the admin override — public site will fall back to gh_homepage
    setRepos((prev) =>
      prev.map((r) =>
        r.repo_name === repoName
          ? { ...r, demo_url: r.gh_homepage, demo_url_override: "" }
          : r
      )
    );
    setDirtyState((prev) => ({
      ...prev,
      [repoName]: { ...(prev[repoName] || {}), demo_url_override: "__cleared__" },
    }));
    setSaveStatus((prev) => ({ ...prev, [repoName]: "idle" }));
  };

  const handleSave = async (repoName) => {
    setSaveStatus((prev) => ({ ...prev, [repoName]: "saving" }));
    const repo = repos.find((r) => r.repo_name === repoName);
    // Save null for demo_url when the admin cleared their override, so the
    // public site falls back to the GitHub homepage field.
    const demoToSave =
      repo.demo_url_override === "" || repo.demo_url === repo.gh_homepage
        ? null
        : repo.demo_url_override || repo.demo_url;

    try {
      await axios.post("/api/projects", {
        repo_name: repoName,
        display_title: repo.display_title,
        custom_description: repo.custom_description,
        custom_image_url: repo.custom_image_url,
        demo_url: demoToSave,
        is_visible: repo.is_visible,
        priority: repo.priority,
      });

      setSaveStatus((prev) => ({ ...prev, [repoName]: "saved" }));
      setDirtyState((prev) => {
        const next = { ...prev };
        delete next[repoName];
        return next;
      });
      setTimeout(
        () => setSaveStatus((prev) => ({ ...prev, [repoName]: "idle" })),
        2000
      );
    } catch (err) {
      console.error("Error saving:", err);
      setSaveStatus((prev) => ({ ...prev, [repoName]: "idle" }));
    }
  };

  const handleToggleVisibility = (repoName, currentVisibility) => {
    const newVal = !currentVisibility;
    setRepos((prev) =>
      prev.map((r) => (r.repo_name === repoName ? { ...r, is_visible: newVal } : r))
    );
    setDirtyState((prev) => ({
      ...prev,
      [repoName]: { ...(prev[repoName] || {}), is_visible: newVal },
    }));
    setSaveStatus((prev) => ({ ...prev, [repoName]: "idle" }));
  };

  const handleDragStart = (e, index) => {
    const tag = e.target?.tagName?.toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "button" || tag === "select") {
      e.preventDefault();
      return;
    }
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
    try {
      e.dataTransfer.setData("text/plain", `${index}`);
    } catch (_) {}
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDrop = (e, targetIndex) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }

    const newRepos = [...repos];
    const [moved] = newRepos.splice(draggedIndex, 1);
    newRepos.splice(targetIndex, 0, moved);

    const updated = newRepos.map((r, idx) => ({ ...r, priority: idx }));
    setRepos(updated);
    setOrderDirty(true);
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleSaveAllPriorities = async () => {
    setOrderSaving(true);
    setOrderSaved(false);
    try {
      const updates = repos.map((item, index) => ({
        repo_name: item.repo_name,
        display_title: item.display_title || item.repo_name,
        priority: index,
        is_visible: item.is_visible,
      }));
      const res = await axios.post("/api/projects", updates);
      if (res.data?.success) {
        setOrderSaved(true);
        setOrderDirty(false);
        setRepos((prev) => prev.map((r, idx) => ({ ...r, priority: idx })));
        setTimeout(() => setOrderSaved(false), 3000);
      }
    } catch (err) {
      console.error("Error saving project order:", err);
      alert("Failed to save order: " + (err.response?.data?.error || err.message));
    } finally {
      setOrderSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post("/api/auth/logout");
    } catch (e) {}
    if (typeof window !== "undefined") {
      localStorage.removeItem("neon_auth_token");
      localStorage.removeItem("neon_auth_user");
      localStorage.removeItem("admin_auth");
      localStorage.removeItem("admin_user");
    }
    router.push("/login");
  };

  const getSaveButton = (repoName) => {
    const status = saveStatus[repoName] || "idle";
    const isDirty = !!dirtyState[repoName];

    if (status === "saving") {
      return (
        <Button variant="secondary" size="sm" disabled style={{ minWidth: "90px" }}>
          Saving...
        </Button>
      );
    }
    if (status === "saved") {
      return (
        <Button
          variant="success"
          size="sm"
          style={{ minWidth: "90px", background: "#198754", borderColor: "#198754" }}
        >
          <AiOutlineCheck /> Saved
        </Button>
      );
    }
    if (isDirty) {
      return (
        <Button
          variant="warning"
          size="sm"
          style={{ minWidth: "90px", color: "#000" }}
          onClick={() => handleSave(repoName)}
        >
          <AiOutlineSave /> Save
        </Button>
      );
    }
    return (
      <Button variant="outline-secondary" size="sm" style={{ minWidth: "90px" }} disabled>
        <AiOutlineSave /> Save
      </Button>
    );
  };

  const cardStyle = {
    background: "rgba(17, 10, 26, 0.85)",
    backdropFilter: "blur(10px)",
    border: "1px solid rgba(192, 132, 245, 0.2)",
    borderRadius: "12px",
    marginBottom: "10px",
    transition: "border-color 0.2s",
  };

  const headerStyle = (isExpanded, isDirty) => ({
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "14px 16px",
    cursor: "pointer",
    borderRadius: isExpanded ? "12px 12px 0 0" : "12px",
    borderBottom: isExpanded ? "1px solid rgba(192, 132, 245, 0.15)" : "none",
    background: isDirty ? "rgba(255, 193, 7, 0.05)" : "transparent",
  });

  const inputStyle = (hasOverride) => ({
    background: "rgba(255,255,255,0.06)",
    color: "white",
    border: `1px solid ${hasOverride ? "rgba(192,132,245,0.4)" : "rgba(255,255,255,0.15)"}`,
  });

  const renderTabBar = () => (
    <div style={{
      background: "rgba(17, 10, 26, 0.98)",
      borderBottom: "1px solid rgba(192, 132, 245, 0.25)",
      padding: "8px 20px",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      flexShrink: 0,
      position: activeTab === "resume_studio" ? "relative" : "sticky",
      top: activeTab === "resume_studio" ? 0 : "68px",
      zIndex: 100,
    }}>
      <div className="d-flex align-items-center gap-2">
        <Button
          size="sm"
          variant={activeTab === "projects" ? "primary" : "outline-secondary"}
          onClick={() => setActiveTab("projects")}
          style={{
            fontWeight: "600",
            fontSize: "0.85rem",
            background: activeTab === "projects" ? "#623686" : "transparent",
            borderColor: activeTab === "projects" ? "#623686" : "rgba(255,255,255,0.2)",
            color: "#fff",
          }}
        >
          <AiOutlineAppstore className="me-1" /> Project Management
        </Button>

        <Button
          size="sm"
          variant={activeTab === "resume_display" ? "primary" : "outline-secondary"}
          onClick={() => setActiveTab("resume_display")}
          style={{
            fontWeight: "600",
            fontSize: "0.85rem",
            background: activeTab === "resume_display" ? "#623686" : "transparent",
            borderColor: activeTab === "resume_display" ? "#623686" : "rgba(255,255,255,0.2)",
            color: "#fff",
          }}
        >
          <AiOutlineGlobal className="me-1" /> Resume Display
        </Button>

        <Button
          size="sm"
          variant={activeTab === "resume_studio" ? "primary" : "outline-secondary"}
          onClick={() => {
            setSelectedResumeId(null);
            setActiveTab("resume_studio");
          }}
          style={{
            fontWeight: "600",
            fontSize: "0.85rem",
            background: activeTab === "resume_studio" ? "linear-gradient(135deg, #8a2be2 0%, #4a00e0 100%)" : "transparent",
            border: activeTab === "resume_studio" ? "none" : "1px solid rgba(192,132,245,0.4)",
            color: activeTab === "resume_studio" ? "#fff" : "#c084f5",
          }}
        >
          <AiOutlineThunderbolt className="me-1" /> AI Resume Studio
        </Button>

        <Button
          size="sm"
          variant={activeTab === "video_intros" ? "primary" : "outline-secondary"}
          onClick={() => setActiveTab("video_intros")}
          style={{
            fontWeight: "600",
            fontSize: "0.85rem",
            background: activeTab === "video_intros" ? "#623686" : "transparent",
            borderColor: activeTab === "video_intros" ? "#623686" : "rgba(255,255,255,0.2)",
            color: "#fff",
          }}
        >
          <AiOutlineVideoCamera className="me-1" /> Video Intros
        </Button>
      </div>

      <Button
        size="sm"
        id="logout-button"
        variant="outline-danger"
        onClick={handleLogout}
        style={{ fontSize: "0.8rem" }}
      >
        <AiOutlineLogout /> Logout
      </Button>
    </div>
  );

  if (activeTab === "resume_studio") {
    return (
      <div style={{
        paddingTop: "68px",
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        background: "#0d0617",
        overflow: "hidden",
      }}>
        {renderTabBar()}
        <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          <ResumeStudio 
            initialResumeId={selectedResumeId}
            onBackToDashboard={() => setActiveTab("projects")} 
          />
        </div>
      </div>
    );
  }

  if (activeTab === "resume_display") {
    return (
      <div style={{
        paddingTop: "68px",
        minHeight: "100vh",
        background: "#0d0617",
      }}>
        <Particle />
        {renderTabBar()}
        <Container style={{ paddingTop: "24px", paddingBottom: "60px" }}>
          <ResumeDisplay 
            onOpenStudioWithResume={(id) => {
              setSelectedResumeId(id);
              setActiveTab("resume_studio");
            }}
            onSwitchToStudio={() => {
              setSelectedResumeId(null);
              setActiveTab("resume_studio");
            }}
          />
        </Container>
      </div>
    );
  }

  if (activeTab === "video_intros") {
    return (
      <div style={{
        paddingTop: "68px",
        minHeight: "100vh",
        background: "#0d0617",
      }}>
        <Particle />
        {renderTabBar()}
        <Container style={{ paddingTop: "24px", paddingBottom: "60px" }}>
          <IntroVideoManager />
        </Container>
      </div>
    );
  }

  return (
    <div style={{ paddingTop: "68px", minHeight: "100vh", background: "#0d0617" }}>
      <Particle />
      {renderTabBar()}
      <Container style={{ paddingTop: "24px", paddingBottom: "60px" }}>

        <div className="d-flex justify-content-between align-items-center mb-3">
          <h1 className="project-heading" style={{ margin: 0 }}>
            Project <strong className="purple">Management </strong>
          </h1>
          <div className="d-flex align-items-center gap-2">
            <Button
              variant={orderSaved ? "success" : orderDirty ? "warning" : "primary"}
              onClick={handleSaveAllPriorities}
              disabled={orderSaving}
              style={{
                background: orderSaved
                  ? "#198754"
                  : orderDirty
                  ? "#b78103"
                  : "#623686",
                borderColor: orderSaved
                  ? "#198754"
                  : orderDirty
                  ? "#d39e00"
                  : "#623686",
                fontWeight: "600",
                fontSize: "0.85rem",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                boxShadow: orderDirty ? "0 0 12px rgba(255, 193, 7, 0.4)" : "none",
              }}
            >
              {orderSaving ? (
                "Saving Order..."
              ) : orderSaved ? (
                <><AiOutlineCheck /> Order Saved!</>
              ) : orderDirty ? (
                <><AiOutlineSave /> Save Order (Unsaved Changes)</>
              ) : (
                <><AiOutlineSave /> Save Order ({repos.length})</>
              )}
            </Button>
          </div>
        </div>
        <p style={{ color: "rgba(255,255,255,0.5)", marginBottom: "20px" }}>
          {repos.length} repositories found. Drag to reorder. Yellow border = unsaved changes.
        </p>

        {loading ? (
          <p style={{ color: "gray", textAlign: "center" }}>Loading repositories...</p>
        ) : (
          <div style={{ display: "grid", gap: "10px" }}>
            {repos.map((repo, index) => {
              const isExpanded = !!expandedRepos[repo.repo_name];
              const isDirty = !!dirtyState[repo.repo_name];
              const isBeingDragged = draggedIndex === index;
              const isDragTarget = dragOverIndex === index;

              return (
                <div
                  key={repo.repo_name}
                  draggable={true}
                  onDragStart={(e) => handleDragStart(e, index)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDrop={(e) => handleDrop(e, index)}
                  onDragEnd={handleDragEnd}
                  style={{
                    ...cardStyle,
                    borderColor: isDragTarget
                      ? "#c084f5"
                      : isDirty
                      ? "rgba(255, 193, 7, 0.4)"
                      : "rgba(192, 132, 245, 0.2)",
                    boxShadow: isDragTarget
                      ? "0 0 16px rgba(192, 132, 245, 0.4)"
                      : "none",
                    opacity: isBeingDragged ? 0.35 : repo.is_visible ? 1 : 0.55,
                    transform: isDragTarget ? "scale(1.005)" : "none",
                    transition: "transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease",
                  }}
                >
                  {/* ── Accordion Header ── */}
                  <div style={headerStyle(isExpanded, isDirty)}>
                    {/* Drag handle & Priority Badge */}
                    <div className="d-flex align-items-center gap-2" style={{ flexShrink: 0 }}>
                      <span
                        style={{ cursor: "grab", color: "white", padding: "2px 4px", display: "flex", alignItems: "center" }}
                        title="Drag to reorder"
                      >
                        <DragHandleIcon />
                      </span>

                      <span
                        style={{
                          fontSize: "0.75rem",
                          fontWeight: "700",
                          color: repo.is_visible ? "#c084f5" : "rgba(255,255,255,0.4)",
                          background: "rgba(255,255,255,0.06)",
                          borderRadius: "4px",
                          padding: "2px 6px",
                          minWidth: "28px",
                          textAlign: "center",
                        }}
                        title={`Showcase Priority #${index + 1}`}
                      >
                        #{index + 1}
                      </span>
                    </div>

                              {/* Expand caret */}
                              <span
                                onClick={() => toggleExpand(repo.repo_name)}
                                style={{ color: "rgba(255,255,255,0.4)", flexShrink: 0 }}
                              >
                                {isExpanded ? (
                                  <AiOutlineDown size={14} />
                                ) : (
                                  <AiOutlineRight size={14} />
                                )}
                              </span>

                              {/* Clickable title area */}
                              <div
                                onClick={() => toggleExpand(repo.repo_name)}
                                style={{ flex: 1, minWidth: 0 }}
                              >
                                <span style={{ color: "white", fontWeight: 600, fontSize: "0.95rem" }}>
                                  {repo.display_title}
                                </span>
                                <span style={{ color: "rgba(255,255,255,0.4)", fontSize: "0.8rem", marginLeft: "8px" }}>
                                  {repo.repo_name}
                                </span>
                                {repo.is_fork && (
                                  <Badge bg="secondary" className="ms-2" style={{ fontSize: "0.7rem" }}>
                                    Fork
                                  </Badge>
                                )}
                                {repo.language && (
                                  <Badge
                                    bg="dark"
                                    className="ms-2"
                                    style={{ fontSize: "0.7rem", color: "#c084f5", border: "1px solid #c084f5" }}
                                  >
                                    {repo.language}
                                  </Badge>
                                )}
                                {repo.demo_url && (
                                  <Badge bg="info" className="ms-2" style={{ fontSize: "0.7rem" }}>
                                    Demo
                                  </Badge>
                                )}
                                {isDirty && (
                                  <Badge bg="warning" text="dark" className="ms-2" style={{ fontSize: "0.7rem" }}>
                                    Unsaved
                                  </Badge>
                                )}
                              </div>

                              {/* Quick demo link — only when a URL exists */}
                              {repo.demo_url && (
                                <Button
                                  variant="outline-info"
                                  size="sm"
                                  href={repo.demo_url}
                                  target="_blank"
                                  style={{ flexShrink: 0, padding: "2px 6px" }}
                                  title="View Live Demo"
                                >
                                  <CgWebsite />
                                </Button>
                              )}

                              {/* Visibility toggle */}
                              <Button
                                variant={repo.is_visible ? "success" : "outline-secondary"}
                                size="sm"
                                onClick={() => handleToggleVisibility(repo.repo_name, repo.is_visible)}
                                title={repo.is_visible ? "Visible on site" : "Hidden from site"}
                                style={{ flexShrink: 0 }}
                              >
                                {repo.is_visible ? <AiOutlineEye /> : <AiOutlineEyeInvisible />}
                              </Button>

                              {/* Smart save button */}
                              <div style={{ flexShrink: 0 }}>{getSaveButton(repo.repo_name)}</div>
                            </div>

                            {/* ── Accordion Body ── */}
                            <Collapse in={isExpanded}>
                              <div>
                                <div style={{ padding: "16px 20px", display: "grid", gap: "14px" }}>
                                  {/* Row 1: Title + Demo URL */}
                                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                                    <Form.Group>
                                      <Form.Label style={{ color: "rgba(255,255,255,0.6)", fontSize: "0.8rem", marginBottom: "4px" }}>
                                        Custom Display Title
                                      </Form.Label>
                                      <Form.Control
                                        size="sm"
                                        value={repo.display_title}
                                        placeholder="Custom Title"
                                        style={inputStyle(false)}
                                        onChange={(e) =>
                                          handleFieldChange(repo.repo_name, "display_title", e.target.value)
                                        }
                                      />
                                    </Form.Group>

                                    {/* Demo URL with source indicator */}
                                    <Form.Group>
                                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "4px" }}>
                                        <Form.Label style={{ color: "rgba(255,255,255,0.6)", fontSize: "0.8rem", margin: 0 }}>
                                          Demo / Live URL
                                        </Form.Label>
                                        <span style={{ fontSize: "0.7rem" }}>
                                          {repo.demo_url_override ? (
                                            <span style={{ color: "#c084f5" }}>Admin Override</span>
                                          ) : repo.gh_homepage ? (
                                            <span style={{ color: "#6ec6ff" }}>GitHub Auto</span>
                                          ) : (
                                            <span style={{ color: "rgba(255,255,255,0.3)" }}>None</span>
                                          )}
                                          {repo.demo_url_override && (
                                            <Button
                                              variant="link"
                                              size="sm"
                                              style={{ color: "rgba(255,255,255,0.4)", padding: "0 0 0 6px", fontSize: "0.72rem" }}
                                              onClick={() => handleResetDemoUrl(repo.repo_name)}
                                              title="Clear override — revert to GitHub website field"
                                            >
                                              Reset to GitHub
                                            </Button>
                                          )}
                                        </span>
                                      </div>
                                      <Form.Control
                                        size="sm"
                                        value={repo.demo_url}
                                        placeholder={repo.gh_homepage || "https://..."}
                                        style={inputStyle(!!repo.demo_url_override)}
                                        onChange={(e) => {
                                          handleFieldChange(repo.repo_name, "demo_url", e.target.value);
                                          handleFieldChange(repo.repo_name, "demo_url_override", e.target.value);
                                        }}
                                      />
                                      {repo.gh_homepage && !repo.demo_url_override && (
                                        <Form.Text style={{ color: "rgba(110,198,255,0.6)", fontSize: "0.72rem" }}>
                                          Auto-fetched from GitHub: {repo.gh_homepage}
                                        </Form.Text>
                                      )}
                                    </Form.Group>
                                  </div>

                                  {/* Row 2: Description */}
                                  <Form.Group>
                                    <Form.Label style={{ color: "rgba(255,255,255,0.6)", fontSize: "0.8rem", marginBottom: "4px" }}>
                                      Custom Description
                                    </Form.Label>
                                    <Form.Control
                                      as="textarea"
                                      rows={3}
                                      value={repo.custom_description}
                                      placeholder="Override the GitHub description..."
                                      style={inputStyle(false)}
                                      onChange={(e) =>
                                        handleFieldChange(repo.repo_name, "custom_description", e.target.value)
                                      }
                                    />
                                  </Form.Group>

                                  {/* Row 3: Custom Image URL */}
                                  <Form.Group>
                                    <Form.Label style={{ color: "rgba(255,255,255,0.6)", fontSize: "0.8rem", marginBottom: "4px" }}>
                                      Custom Image URL
                                    </Form.Label>
                                    <Form.Control
                                      size="sm"
                                      value={repo.custom_image_url}
                                      placeholder="https://... or /image.png (leave blank to use GitHub social preview)"
                                      style={inputStyle(false)}
                                      onChange={(e) =>
                                        handleFieldChange(repo.repo_name, "custom_image_url", formatImageUrl(e.target.value))
                                      }
                                    />
                                    {repo.custom_image_url && (
                                      <div style={{ marginTop: "8px", display: "flex", alignItems: "center", gap: "10px" }}>
                                        <img
                                          src={formatImageUrl(repo.custom_image_url)}
                                          alt="Preview"
                                          style={{ maxHeight: "48px", maxWidth: "90px", borderRadius: "4px", border: "1px solid rgba(192,132,245,0.4)", objectFit: "cover" }}
                                          onError={(e) => { e.target.style.display = 'none'; }}
                                        />
                                        <span style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.5)" }}>Image preview</span>
                                      </div>
                                    )}
                                  </Form.Group>
                                </div>
                              </div>
                            </Collapse>
                          </div>
                    );
                  })}
                </div>
        )}
      </Container>
    </div>
  );
}

export default AdminDashboard;
