"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useStudy, StudyDocument } from "@/app/providers";
import { extractFromFile, ImagePayload, ALL_EXTENSIONS, IMAGE_EXTENSIONS, TEXT_EXTENSIONS } from "@/utils/fileParser";
import VisualGraph from "./VisualGraph";
import AudioPlayer from "./AudioPlayer";
import QuizModule from "./QuizModule";
import ProgressPanel from "./ProgressPanel";

export default function Workspace() {
  const {
    name,
    learningStyle,
    documents,
    currentDocId,
    weakConcepts,
    apiKey,
    demoMode,
    addDocument,
    deleteDocument,
    setCurrentDocId,
    setApiKey,
    setDemoMode,
    clearProfile,
    setLearningStyle
  } = useStudy();

  const [activeTab, setActiveTab] = useState<string>("textual");
  const [inputText, setInputText] = useState("");
  const [inputTitle, setInputTitle] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);

  // File upload states
  const [modalTab, setModalTab] = useState<"file" | "paste">("file");
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [imagePayload, setImagePayload] = useState<ImagePayload | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);


  const handleFileSelect = useCallback(async (file: File) => {
    setUploadedFile(file);
    setImagePayload(null);
    setExtractError(null);
    setIsExtracting(true);
    if (!inputTitle) {
      setInputTitle(file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "));
    }
    try {
      const result = await extractFromFile(file);
      if (typeof result === "string") {
        setInputText(result);
      } else {
        // Image payload — text stays empty; API will use vision
        setImagePayload(result);
        setInputText("[image]"); // non-empty sentinel so submit button enables
      }
    } catch (err: any) {
      setExtractError(err.message || "Failed to read file.");
      setInputText("");
    } finally {
      setIsExtracting(false);
    }
  }, [inputTitle]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  }, [handleFileSelect]);

  const openModalClean = () => {
    setUploadedFile(null);
    setImagePayload(null);
    setExtractError(null);
    setInputText("");
    setInputTitle("");
    setModalTab("file");
    setShowUploadModal(true);
  };

  // Default to student's learning style when documents load
  useEffect(() => {
    if (learningStyle) {
      setActiveTab(learningStyle);
    }
  }, [learningStyle]);

  const currentDoc = documents.find((d) => d.id === currentDocId) || null;

  const handleStudySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const hasContent = imagePayload || inputText.replace("[image]", "").trim();
    if (!hasContent) return;

    setIsLoading(true);
    setShowUploadModal(false);

    try {
      const res = await fetch("/api/study", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "process_document",
          text: imagePayload ? "" : inputText,
          imageBase64:  imagePayload?.base64   ?? null,
          imageMimeType: imagePayload?.mimeType ?? null,
          style: learningStyle,
          weakConcepts,
          apiKey,
          demoMode
        })
      });

      const data = await res.json();
      if (res.ok && data.summary) {
        const newDoc: StudyDocument = {
          id: `doc-${Math.random().toString(36).substring(2, 11)}`,
          title: inputTitle.trim() || data.title || "Study Session",
          rawText: inputText,
          summary: data.summary,
          conceptGraph: data.conceptGraph,
          speechText: data.speechText,
          quizzes: data.quizzes || [],
          flashcards: data.flashcards || [],
          createdAt: new Date().toLocaleDateString()
        };
        addDocument(newDoc);
        setInputText("");
        setInputTitle("");
      } else {
        throw new Error(data.error || "Failed to process content");
      }
    } catch (err: any) {
      alert(`Error: ${err.message || "Failed to contact study assistant"}`);
    } finally {
      setIsLoading(false);
    }
  };

  const loadSampleData = () => {
    setInputTitle("Photosynthesis Lecture");
    setInputText("Photosynthesis is a process used by plants and other organisms to convert light energy into chemical energy. The light reactions happen inside the thylakoid membranes of chloroplasts, split water to produce oxygen, and create ATP and NADPH. The Calvin cycle occurs in the stroma fluid, using ATP and NADPH to fix carbon dioxide gas into solid glucose food.");
    setShowUploadModal(true);
  };

  return (
    <div className="dashboard-grid fade-in">
      
      {/* SIDEBAR */}
      <aside className="sidebar">
        
        {/* Profile Card */}
        <div className="glass-panel profile-card glowing-primary">
          <div className="profile-avatar">🎓</div>
          <div>
            <h3 style={{ fontSize: "18px", fontWeight: "700" }}>{name}</h3>
            <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "2px" }}>Active Learning Profile</p>
          </div>
          
          <div className={`style-badge style-${learningStyle}`}>
            {learningStyle === "visual" && "📊 Visual"}
            {learningStyle === "textual" && "📖 Textual"}
            {learningStyle === "auditory" && "🎧 Auditory"}
            {learningStyle === "kinesthetic" && "🛠️ Kinesthetic"}
          </div>

          <div style={{ display: "flex", gap: "8px", width: "100%", marginTop: "8px" }}>
            <button 
              className="btn" 
              style={{ flex: 1, padding: "8px", fontSize: "11px" }}
              onClick={() => {
                const nextStyles: Record<string, string> = {
                  visual: "textual",
                  textual: "auditory",
                  auditory: "kinesthetic",
                  kinesthetic: "visual"
                };
                setLearningStyle(nextStyles[learningStyle || "visual"] as any);
              }}
            >
              🔄 Cycle Style
            </button>
            <button 
              className="btn" 
              style={{ padding: "8px", fontSize: "11px", color: "var(--danger)" }}
              onClick={clearProfile}
            >
              Log Out
            </button>
          </div>
        </div>

        {/* Study Materials List */}
        <div className="glass-panel history-card glowing-secondary">
          <h4 style={{ fontSize: "14px", fontWeight: "700", color: "white" }}>📚 Study Notes</h4>
          
          <button 
            className="btn btn-primary" 
            style={{ width: "100%", marginTop: "12px", padding: "10px", fontSize: "12px" }}
            onClick={() => openModalClean()}
          >
            + Add New Notes
          </button>

          {documents.length === 0 ? (
            <div style={{ color: "var(--text-muted)", fontSize: "12px", textAlign: "center", padding: "20px 0" }}>
              No documents uploaded yet.
              <button 
                onClick={loadSampleData} 
                style={{ background: "none", border: "none", color: "var(--secondary)", cursor: "pointer", textDecoration: "underline", display: "block", margin: "8px auto 0" }}
              >
                Load Sample Topic
              </button>
            </div>
          ) : (
            <div className="history-list">
              {documents.map((doc) => (
                <div 
                  key={doc.id} 
                  className="history-item"
                  style={{
                    borderColor: currentDocId === doc.id ? "var(--secondary)" : undefined,
                    background: currentDocId === doc.id ? "rgba(6, 182, 212, 0.05)" : undefined,
                  }}
                  onClick={() => setCurrentDocId(doc.id)}
                >
                  <span style={{ fontWeight: "600", color: currentDocId === doc.id ? "white" : "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "160px" }}>
                    {doc.title}
                  </span>
                  <button
                    style={{ background: "none", border: "none", color: "var(--danger)", cursor: "pointer", fontSize: "12px" }}
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteDocument(doc.id);
                    }}
                  >
                    🗑️
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* System Settings API Key */}
        <div className="glass-panel" style={{ padding: "16px", fontSize: "12px" }}>
          <span style={{ fontWeight: "700", color: "white", display: "block", marginBottom: "8px" }}>⚙️ API Controls</span>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <label style={{ color: "var(--text-muted)" }}>Gemini API Key</label>
            <input
              type="password"
              placeholder="Paste Key (sk-or-AIza...)"
              className="text-input"
              style={{ fontSize: "11px", padding: "8px" }}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
            {demoMode ? (
              <span style={{ color: "var(--warning)", fontSize: "10px" }}>⚠️ Running in Local Demo Mode</span>
            ) : (
              <span style={{ color: "var(--success)", fontSize: "10px" }}>✓ Connected to Gemini Live API</span>
            )}
            <button
              className="btn"
              style={{ fontSize: "10px", padding: "6px" }}
              onClick={() => setDemoMode(!demoMode)}
            >
              Toggle Demo Mode ({demoMode ? "OFF" : "ON"})
            </button>
          </div>
        </div>

      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="main-content">
        
        {/* API Warning banner */}
        {demoMode && (
          <div className="key-setup-bar">
            <span>
              💡 <strong>Demo Mode active!</strong> Pasting a custom Gemini API Key in the sidebar enables full AI generation for any textbook notes you paste. Otherwise, try pasting text containing "Photosynthesis" to see the responsive demo in action!
            </span>
          </div>
        )}

        {isLoading ? (
          <div className="glass-panel loading-overlay" style={{ minHeight: "450px" }}>
            <div className="spinner" />
            <h3 style={{ fontWeight: "700", fontSize: "18px" }}>AI Study Buddy is analyzing your notes...</h3>
            <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>
              Structuring text, creating mind maps, writing lecture transcripts, and drafting quizzes.
            </p>
          </div>
        ) : currentDoc ? (
          <>
            {/* Workspace View Selector */}
            <nav className="workspace-tabs">
              <button
                className={`tab-btn ${activeTab === "textual" ? "active" : ""}`}
                onClick={() => setActiveTab("textual")}
              >
                📖 Study Notes {learningStyle === "textual" && "⭐️"}
              </button>
              <button
                className={`tab-btn ${activeTab === "visual" ? "active" : ""}`}
                onClick={() => setActiveTab("visual")}
              >
                📊 Mind Map {learningStyle === "visual" && "⭐️"}
              </button>
              <button
                className={`tab-btn ${activeTab === "auditory" ? "active" : ""}`}
                onClick={() => setActiveTab("auditory")}
              >
                🎧 Lecture {learningStyle === "auditory" && "⭐️"}
              </button>
              <button
                className={`tab-btn ${activeTab === "kinesthetic" ? "active" : ""}`}
                onClick={() => setActiveTab("kinesthetic")}
              >
                🛠️ Practice {learningStyle === "kinesthetic" && "⭐️"}
              </button>
              <button
                className={`tab-btn ${activeTab === "progress" ? "active" : ""}`}
                onClick={() => setActiveTab("progress")}
              >
                📈 Study Plan
              </button>
            </nav>

            {/* Render Active View Panels */}
            <div className="glass-panel workspace-panel glowing-primary">
              
              {activeTab === "textual" && (
                <div className="textual-content fade-in">
                  <h3 style={{ fontSize: "20px", fontWeight: "700", color: "white", borderBottom: "1px solid var(--glass-border)", paddingBottom: "12px" }}>
                    {currentDoc.title}
                  </h3>
                  <div 
                    style={{ color: "var(--text-muted)", fontSize: "15px", lineHeight: "1.6" }}
                    dangerouslySetInnerHTML={{ 
                      __html: currentDoc.summary
                        // Simple custom markdown line parser for layout tags
                        .replace(/^### (.*$)/gim, '<h3 style="color:white; font-size:18px; margin-top:16px; margin-bottom:8px;">$1</h3>')
                        .replace(/^## (.*$)/gim, '<h2 style="color:white; font-size:20px; margin-top:20px; margin-bottom:10px; border-left:3px solid var(--primary); padding-left:12px;">$1</h2>')
                        .replace(/^\* (.*$)/gim, '<li style="margin-left: 20px; margin-bottom: 6px;">$1</li>')
                        .replace(/^- (.*$)/gim, '<li style="margin-left: 20px; margin-bottom: 6px;">$1</li>')
                        .replace(/\*\*(.*?)\*\*/g, '<strong style="color:white;">$1</strong>')
                    }}
                  />
                </div>
              )}

              {activeTab === "visual" && (
                <VisualGraph code={currentDoc.conceptGraph} />
              )}

              {activeTab === "auditory" && (
                <AudioPlayer speechText={currentDoc.speechText} />
              )}

              {activeTab === "kinesthetic" && (
                <QuizModule quizzes={currentDoc.quizzes} flashcards={currentDoc.flashcards} />
              )}

              {activeTab === "progress" && (
                <ProgressPanel />
              )}

            </div>
          </>
        ) : (
          // Welcome screen if no notes uploaded
          <div className="glass-panel" style={{ padding: "60px", textAlign: "center", display: "flex", flexDirection: "column", gap: "20px", alignItems: "center" }}>
            <span style={{ fontSize: "48px" }}>📚</span>
            <h2 style={{ fontSize: "24px", fontWeight: "700" }}>Your Study Workspace is Empty</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "15px", maxWidth: "450px" }}>
              Upload your textbook notes, lecture slides, or exam sheets to get started. AI Study Buddy will rewrite them to fit your mind.
            </p>
            <div style={{ display: "flex", gap: "12px", marginTop: "8px" }}>
              <button className="btn btn-primary" onClick={() => openModalClean()}>
                Add Study Material
              </button>
              <button className="btn" onClick={loadSampleData}>
                Try Demo Topic
              </button>
            </div>
          </div>
        )}

      </main>

      {/* UPLOAD MODAL */}
      {showUploadModal && (
        <div style={{
          position: "fixed",
          top: 0, left: 0,
          width: "100vw", height: "100vh",
          background: "rgba(3, 5, 12, 0.85)",
          backdropFilter: "blur(10px)",
          zIndex: 1000,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "20px"
        }}>
          <div className="glass-panel glowing-primary fade-in" style={{ width: "100%", maxWidth: "620px", padding: "36px", display: "flex", flexDirection: "column", gap: "20px" }}>

            {/* Header */}
            <div>
              <h3 style={{ fontSize: "22px", fontWeight: "700", color: "white" }}>Add Study Material</h3>
              <p style={{ color: "var(--text-muted)", fontSize: "14px", marginTop: "4px" }}>
                Upload a file or paste text — AI will generate notes, mind maps, quizzes & more.
              </p>
            </div>

            {/* Mode Selector Tabs */}
            <div style={{ display: "flex", background: "rgba(255,255,255,0.03)", border: "1px solid var(--glass-border)", borderRadius: "var(--radius-sm)", padding: "4px", gap: "4px" }}>
              {(["file", "paste"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setModalTab(t)}
                  style={{
                    flex: 1, padding: "9px", borderRadius: "6px", border: "none",
                    fontFamily: "var(--font-family)", fontSize: "13px", fontWeight: "700",
                    cursor: "pointer", transition: "var(--transition-fast)",
                    background: modalTab === t ? "var(--primary)" : "transparent",
                    color: modalTab === t ? "white" : "var(--text-muted)",
                    boxShadow: modalTab === t ? "var(--shadow-glow)" : "none"
                  }}
                >
                  {t === "file" ? "📁 Upload File" : "📋 Paste Text"}
                </button>
              ))}
            </div>

            <form onSubmit={handleStudySubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>

              {/* Title always visible */}
              <div className="input-group">
                <label className="input-label">Topic / Lecture Title</label>
                <input
                  type="text"
                  placeholder="e.g. Photosynthesis Chapter 1"
                  className="text-input"
                  value={inputTitle}
                  onChange={(e) => setInputTitle(e.target.value)}
                  required
                />
              </div>

              {/* FILE UPLOAD TAB */}
              {modalTab === "file" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  {/* Hidden file input */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={ALL_EXTENSIONS.join(",")}
                    style={{ display: "none" }}
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileSelect(f); }}
                  />

                  {/* Drop zone */}
                  <div
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      border: `2px dashed ${isDragging ? "var(--primary)" : uploadedFile ? "var(--success)" : "rgba(255,255,255,0.1)"}`,
                      borderRadius: "var(--radius-md)",
                      padding: "36px 20px",
                      textAlign: "center",
                      cursor: "pointer",
                      background: isDragging ? "rgba(139,92,246,0.05)" : uploadedFile ? "rgba(16,185,129,0.04)" : "rgba(255,255,255,0.01)",
                      transition: "var(--transition-normal)",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "10px"
                    }}
                  >
                    {isExtracting ? (
                      <>
                        <div className="spinner" />
                        <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>Reading file contents...</p>
                      </>
                    ) : imagePayload && !extractError ? (
                      // ── IMAGE PREVIEW ──
                      <>
                        <img
                          src={imagePayload.previewUrl}
                          alt="uploaded"
                          style={{ maxHeight: "160px", maxWidth: "100%", borderRadius: "8px", objectFit: "contain", boxShadow: "0 4px 20px rgba(0,0,0,0.4)" }}
                        />
                        <p style={{ color: "white", fontWeight: "700", fontSize: "14px", marginTop: "6px" }}>{imagePayload.fileName}</p>
                        <p style={{ color: "var(--success)", fontSize: "13px" }}>✓ Image ready — Gemini Vision will read it</p>
                        <p style={{ color: "var(--text-dim)", fontSize: "11px" }}>Click to replace image</p>
                      </>
                    ) : uploadedFile && !extractError ? (
                      // ── TEXT FILE SUCCESS ──
                      <>
                        <span style={{ fontSize: "36px" }}>
                          {uploadedFile.name.endsWith(".pdf") ? "📕" : uploadedFile.name.endsWith(".docx") || uploadedFile.name.endsWith(".doc") ? "📘" : "📄"}
                        </span>
                        <p style={{ color: "white", fontWeight: "700", fontSize: "15px" }}>{uploadedFile.name}</p>
                        <p style={{ color: "var(--success)", fontSize: "13px" }}>✓ Text extracted — {inputText.length.toLocaleString()} characters ready</p>
                        <p style={{ color: "var(--text-dim)", fontSize: "11px" }}>Click to replace file</p>
                      </>
                    ) : (
                      // ── EMPTY STATE ──
                      <>
                        <span style={{ fontSize: "40px" }}>☁️</span>
                        <p style={{ color: "white", fontWeight: "600", fontSize: "15px" }}>Drag & drop your file here</p>
                        <p style={{ color: "var(--text-muted)", fontSize: "13px" }}>or click to browse your computer</p>

                        {/* Documents row */}
                        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", justifyContent: "center", marginTop: "6px" }}>
                          {TEXT_EXTENSIONS.map(t => (
                            <span key={t} style={{ background: "rgba(139,92,246,0.1)", color: "#c084fc", border: "1px solid rgba(139,92,246,0.2)", padding: "2px 8px", borderRadius: "4px", fontSize: "11px", fontWeight: "700" }}>
                              {t.toUpperCase()}
                            </span>
                          ))}
                        </div>

                        {/* Images row */}
                        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", justifyContent: "center" }}>
                          {IMAGE_EXTENSIONS.map(t => (
                            <span key={t} style={{ background: "rgba(6,182,212,0.08)", color: "#67e8f9", border: "1px solid rgba(6,182,212,0.2)", padding: "2px 8px", borderRadius: "4px", fontSize: "11px", fontWeight: "700" }}>
                              {t.toUpperCase()}
                            </span>
                          ))}
                        </div>

                        <p style={{ color: "var(--text-dim)", fontSize: "11px", marginTop: "2px" }}>📷 Images are analyzed by Gemini Vision AI</p>
                      </>
                    )}
                  </div>

                  {/* Extraction error */}
                  {extractError && (
                    <div style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: "var(--radius-sm)", padding: "12px", fontSize: "13px", color: "#f87171" }}>
                      ⚠️ {extractError}
                    </div>
                  )}
                </div>
              )}

              {/* PASTE TEXT TAB */}
              {modalTab === "paste" && (
                <div className="input-group">
                  <label className="input-label">Study Notes (Paste Text)</label>
                  <textarea
                    placeholder="Paste your source study text here..."
                    className="text-input textarea-input"
                    style={{ minHeight: "180px" }}
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    required={modalTab === "paste"}
                    autoFocus
                  />
                </div>
              )}

              {/* Action Buttons */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", marginTop: "4px" }}>
                <button type="button" className="btn" onClick={() => setShowUploadModal(false)}>Cancel</button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isExtracting || !inputText.trim()}
                >
                  {isExtracting ? "Extracting..." : "✨ Generate Study Portal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
