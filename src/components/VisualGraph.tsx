"use client";

import React, { useEffect, useState } from "react";
import mermaid from "mermaid";

interface VisualGraphProps {
  code: string;
}

// Initialize Mermaid with a dark/glass style matching our palette
try {
  mermaid.initialize({
    startOnLoad: false,
    theme: "dark",
    securityLevel: "loose",
    themeVariables: {
      background: "rgba(13, 17, 39, 0.4)",
      primaryColor: "#8b5cf6",
      primaryTextColor: "#f3f4f6",
      primaryBorderColor: "#8b5cf6",
      lineColor: "#06b6d4",
      secondaryColor: "#06b6d4",
      tertiaryColor: "#ec4899",
    },
  });
} catch (e) {
  console.error("Error initializing mermaid", e);
}

// Global promise queue to serialize concurrent Mermaid renders (avoids global DOM collisions)
let globalRenderQueue = Promise.resolve();

export default function VisualGraph({ code }: VisualGraphProps) {
  const [svgHtml, setSvgHtml] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  // Helper to parse connections for list-fallback if Mermaid fails
  const parseConnections = (mermaidCode: string) => {
    const lines = mermaidCode.split("\n");
    const connections: { from: string; to: string }[] = [];
    const nodeLabels: Record<string, string> = {};

    lines.forEach((line) => {
      const trimmed = line.trim();
      
      // Extract node definitions like A[Concept Title]
      const nodeMatch = trimmed.match(/([A-Za-z0-9_-]+)\[(.*?)\]/);
      if (nodeMatch) {
        nodeLabels[nodeMatch[1]] = nodeMatch[2];
      }

      // Extract arrows like A --> B
      if (trimmed.includes("-->")) {
        const parts = trimmed.split("-->");
        if (parts.length === 2) {
          const fromNode = parts[0].replace(/[A-Za-z0-9_-]+\[.*?\]/, "").trim().match(/([A-Za-z0-9_-]+)/)?.[1] || parts[0].trim();
          const toNode = parts[1].replace(/[A-Za-z0-9_-]+\[.*?\]/, "").trim().match(/([A-Za-z0-9_-]+)/)?.[1] || parts[1].trim();
          
          connections.push({ from: fromNode, to: toNode });
        }
      }
    });

    return { connections, nodeLabels };
  };

  useEffect(() => {
    if (!code) return;

    let isMounted = true;
    const renderId = `mermaid-chart-${Math.floor(Math.random() * 1000000)}`;

    const renderGraph = () => {
      // Queue this render task
      globalRenderQueue = globalRenderQueue.then(async () => {
        if (!isMounted) return;

        try {
          // Strip out any ```mermaid codeblock wrapper if LLM returned it
          let cleanCode = code
            .replace(/```mermaid/g, "")
            .replace(/```/g, "")
            .trim();

          // Standardize headers
          if (!cleanCode.startsWith("graph") && !cleanCode.startsWith("flowchart")) {
            cleanCode = "graph TD\n" + cleanCode;
          }

          const { svg } = await mermaid.render(renderId, cleanCode);
          if (isMounted) {
            setSvgHtml(svg);
            setError(null);
          }
        } catch (err: any) {
          console.error("Mermaid Render Error:", err);
          if (isMounted) {
            setError("Failed to render graphic. Using text-based concept tree instead.");
          }
        } finally {
          // Clean up temp element injected by Mermaid in body
          const badNode = document.getElementById(renderId);
          if (badNode) badNode.remove();
          const binderyNode = document.getElementById(`d${renderId}`);
          if (binderyNode) binderyNode.remove();
        }
      });
    };

    renderGraph();

    return () => {
      isMounted = false;
      const badNode = document.getElementById(renderId);
      if (badNode) badNode.remove();
      const binderyNode = document.getElementById(`d${renderId}`);
      if (binderyNode) binderyNode.remove();
    };
  }, [code]);

  const { connections, nodeLabels } = parseConnections(code);

  return (
    <div className="visual-container">
      <div style={{ width: "100%", textAlign: "left" }}>
        <h3 style={{ fontSize: "18px", fontWeight: "600", color: "white" }}>Concept & Mind Map</h3>
        <p style={{ color: "var(--text-muted)", fontSize: "14px", marginTop: "4px" }}>
          Interactive mental map showing links between study components.
        </p>
      </div>

      {error ? (
        // Beautiful fallback tree rendering for syntax errors
        <div className="glass-panel" style={{ width: "100%", padding: "20px", background: "rgba(239, 68, 68, 0.02)", borderColor: "rgba(239,68,68,0.1)" }}>
          <p style={{ color: "var(--danger)", fontSize: "14px", fontWeight: "600", marginBottom: "16px" }}>
            ⚠️ Visual Layout Fallback
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {connections.length > 0 ? (
              connections.map((conn, idx) => {
                const fromLabel = nodeLabels[conn.from] || conn.from;
                const toLabel = nodeLabels[conn.to] || conn.to;
                return (
                  <div key={idx} style={{ display: "flex", alignItems: "center", gap: "12px", fontSize: "14px" }}>
                    <span style={{ background: "rgba(139, 92, 246, 0.15)", color: "#c084fc", padding: "6px 12px", borderRadius: "6px", fontWeight: "500", border: "1px solid rgba(139,92,246,0.2)" }}>
                      {fromLabel}
                    </span>
                    <span style={{ color: "var(--secondary)" }}>➔</span>
                    <span style={{ background: "rgba(6, 182, 212, 0.15)", color: "#22d3ee", padding: "6px 12px", borderRadius: "6px", fontWeight: "500", border: "1px solid rgba(6,182,212,0.2)" }}>
                      {toLabel}
                    </span>
                  </div>
                );
              })
            ) : (
              <pre className="mermaid-code-fallback">{code}</pre>
            )}
          </div>
        </div>
      ) : svgHtml ? (
        // Render successful SVG
        <div 
          className="graph-display"
          dangerouslySetInnerHTML={{ __html: svgHtml }} 
        />
      ) : (
        // Loading skeleton
        <div className="glass-panel loading-overlay" style={{ width: "100%", minHeight: "300px" }}>
          <div className="spinner" />
          <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>Generating Mind Map...</p>
        </div>
      )}
    </div>
  );
}
