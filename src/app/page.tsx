"use client";

import { useStudy } from "./providers";
import Onboarding from "@/components/Onboarding";
import Workspace from "@/components/Workspace";

export default function Home() {
  const { learningStyle } = useStudy();

  return (
    <div className="app-container">
      {/* Dynamic Header */}
      <header className="app-header glass-panel glowing-primary fade-in">
        <div className="logo">
          <span className="logo-icon">🧠</span> AI Study Buddy
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <span style={{ fontSize: "12px", color: "var(--text-muted)", background: "rgba(255,255,255,0.03)", padding: "4px 10px", borderRadius: "4px" }}>
            v1.0.0 Stable
          </span>
        </div>
      </header>

      {/* Main Switcher */}
      {learningStyle === null ? (
        <Onboarding />
      ) : (
        <Workspace />
      )}
    </div>
  );
}
