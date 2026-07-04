"use client";

import React from "react";
import { useStudy } from "@/app/providers";

export default function ProgressPanel() {
  const { weakConcepts, removeWeakConcept, learningStyle, name } = useStudy();

  return (
    <div className="progress-container fade-in">
      <div style={{ textAlign: "left" }}>
        <h3 style={{ fontSize: "18px", fontWeight: "600", color: "white" }}>Study Progress & Recommendations</h3>
        <p style={{ color: "var(--text-muted)", fontSize: "14px", marginTop: "4px" }}>
          Track concept mastery and see what to study next, {name}.
        </p>
      </div>

      <div className="grid-2col">
        {/* Concept Mastery List */}
        <div className="glass-panel" style={{ padding: "20px" }}>
          <h4 style={{ fontSize: "15px", fontWeight: "600", color: "white", marginBottom: "16px" }}>
            ⚠️ Weak Concept Categories ({weakConcepts.length})
          </h4>
          
          {weakConcepts.length === 0 ? (
            <div style={{ color: "var(--text-muted)", fontSize: "13px", padding: "12px 0" }}>
              🎉 Great job! No weak concepts identified. Take a quiz to test your knowledge!
            </div>
          ) : (
            <div className="weakness-list">
              {weakConcepts.map((concept, idx) => (
                <div key={idx} className="weakness-item">
                  <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                    <span style={{ fontSize: "14px", fontWeight: "600", color: "white" }}>{concept}</span>
                    <span className="weakness-tag">Needs Review</span>
                  </div>
                  <button
                    className="btn"
                    style={{ padding: "6px 12px", fontSize: "11px", borderRadius: "4px" }}
                    onClick={() => removeWeakConcept(concept)}
                  >
                    Mark Mastered ✓
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Personalized Recommendations */}
        <div className="glass-panel" style={{ padding: "20px" }}>
          <h4 style={{ fontSize: "15px", fontWeight: "600", color: "white", marginBottom: "16px" }}>
            💡 Smart Recommendations
          </h4>
          
          <div style={{ display: "flex", flexDirection: "column", gap: "16px", fontSize: "14px", color: "var(--text-muted)" }}>
            <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
              <span style={{ fontSize: "20px" }}>🎯</span>
              <div>
                <p style={{ color: "white", fontWeight: "600" }}>Adaptive Focus</p>
                {weakConcepts.length > 0 ? (
                  <p style={{ marginTop: "4px" }}>
                    We noticed you had trouble with **{weakConcepts[0]}**. In your next note upload, the AI will automatically customize your quizzes to emphasize this topic.
                  </p>
                ) : (
                  <p style={{ marginTop: "4px" }}>
                    Excellent base knowledge! Keep uploading files to expand your conceptual maps.
                  </p>
                )}
              </div>
            </div>

            <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
              <span style={{ fontSize: "20px" }}>🎨</span>
              <div>
                <p style={{ color: "white", fontWeight: "600" }}>Learning Style Fit</p>
                <p style={{ marginTop: "4px" }}>
                  Your profile is set to **{learningStyle}** learning. We recommend focusing on the:
                  {learningStyle === "visual" && " Mind Map tab to visually anchor connections."}
                  {learningStyle === "textual" && " Study Notes tab to parse headers and keywords."}
                  {learningStyle === "auditory" && " Lecture Player tab to listen to friendly explanations."}
                  {learningStyle === "kinesthetic" && " Flashcard / Quiz module to engage in active recall."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
