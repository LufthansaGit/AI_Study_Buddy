"use client";

import React, { useState } from "react";
import { useStudy } from "@/app/providers";

interface Question {
  id: number;
  text: string;
  options: {
    text: string;
    style: "visual" | "textual" | "kinesthetic" | "auditory";
    emoji: string;
  }[];
}

const quizQuestions: Question[] = [
  {
    id: 1,
    text: "When trying to understand how a complex system works, what helps you most?",
    options: [
      { text: "Looking at a chart, infographic, or flow diagram", style: "visual", emoji: "📊" },
      { text: "Reading a detailed guide, article, or summary sheet", style: "textual", emoji: "📖" },
      { text: "Playing with an interactive model or solving practice problems", style: "kinesthetic", emoji: "🛠️" },
      { text: "Listening to a podcast, video explanation, or audio lecture", style: "auditory", emoji: "🎧" }
    ]
  },
  {
    id: 2,
    text: "What is your go-to technique when preparing for a big exam?",
    options: [
      { text: "Creating color-coded mind maps and connecting related concepts", style: "visual", emoji: "🧠" },
      { text: "Writing out summaries, outlines, and key definitions in lists", style: "textual", emoji: "📝" },
      { text: "Using flashcards and testing myself repeatedly", style: "kinesthetic", emoji: "🃏" },
      { text: "Explaining the concept aloud to myself or a study partner", style: "auditory", emoji: "🗣️" }
    ]
  },
  {
    id: 3,
    text: "If you are trying to learn a brand new skill, you prefer to:",
    options: [
      { text: "Watch video tutorials showing step-by-step demonstrations", style: "visual", emoji: "📺" },
      { text: "Read a technical manual, book chapter, or cheat sheet", style: "textual", emoji: "📚" },
      { text: "Jump right in and learn by doing, troubleshooting errors", style: "kinesthetic", emoji: "⚡" },
      { text: "Join a discussion group or ask someone to talk me through it", style: "auditory", emoji: "💬" }
    ]
  }
];

export default function Onboarding() {
  const { saveProfile, apiKey, demoMode } = useStudy();
  const [userName, setUserName] = useState("");
  const [step, setStep] = useState(1); // 1: Name, 2: Quiz Selection, 3: AI Text Prompt, 4: Result Confirmation
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<("visual" | "textual" | "kinesthetic" | "auditory")[]>([]);
  const [aiPrompt, setAiPrompt] = useState("");
  const [isClassifying, setIsClassifying] = useState(false);
  const [computedStyle, setComputedStyle] = useState<"visual" | "textual" | "kinesthetic" | "auditory" | null>(null);
  const [classificationReason, setClassificationReason] = useState("");

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (userName.trim()) {
      setStep(2);
    }
  };

  const handleQuizAnswer = (style: "visual" | "textual" | "kinesthetic" | "auditory") => {
    const updatedAnswers = [...answers, style];
    setAnswers(updatedAnswers);

    if (currentQuestionIndex < quizQuestions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      // Calculate majority style
      const counts = updatedAnswers.reduce((acc, curr) => {
        acc[curr] = (acc[curr] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      let majorityStyle: "visual" | "textual" | "kinesthetic" | "auditory" = "textual";
      let maxCount = 0;
      Object.entries(counts).forEach(([style, count]) => {
        if (count > maxCount) {
          maxCount = count;
          majorityStyle = style as any;
        }
      });

      setComputedStyle(majorityStyle);
      setClassificationReason("Calculated based on your answers to the learning preference questions.");
      setStep(4);
    }
  };

  const handleAiClassification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;

    setIsClassifying(true);
    try {
      const res = await fetch("/api/study", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "classify",
          text: aiPrompt,
          demoMode,
          apiKey
        })
      });
      
      const data = await res.json();
      if (data.style) {
        setComputedStyle(data.style);
        setClassificationReason(data.explanation || "Classified using AI sentiment analysis.");
        setStep(4);
      } else {
        throw new Error(data.error || "Failed to classify");
      }
    } catch (err) {
      console.error(err);
      // Fallback
      setComputedStyle("textual");
      setClassificationReason("Failed to connect to the AI model, falling back to Textual learning style.");
      setStep(4);
    } finally {
      setIsClassifying(false);
    }
  };

  const finalizeOnboarding = () => {
    if (computedStyle) {
      saveProfile(userName, computedStyle);
    }
  };

  return (
    <div className="onboarding-container">
      <div className="glass-panel onboarding-card fade-in glowing-primary">
        
        {/* STEP 1: Enter Name */}
        {step === 1 && (
          <form onSubmit={handleNameSubmit} className="fade-in" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <h2 style={{ fontSize: "28px", fontWeight: "700" }}>Welcome to AI Study Buddy</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "15px" }}>
              Let's create your personal study portal. To start, what should we call you?
            </p>
            <div className="input-group">
              <label className="input-label">Student Name</label>
              <input
                type="text"
                className="text-input"
                placeholder="Enter your name..."
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                required
                autoFocus
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ alignSelf: "flex-start" }}>
              Get Started →
            </button>
          </form>
        )}

        {/* STEP 2: Choose Assessment Path */}
        {step === 2 && (
          <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            <h2 style={{ fontSize: "24px", fontWeight: "700" }}>Hello, {userName}!</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "15px" }}>
              How would you like us to discover your learning style? Choose one:
            </p>
            <div className="options-grid">
              <button className="option-card" onClick={() => setStep(3)}>
                <div className="option-icon">🧠</div>
                <div>
                  <h4 style={{ fontWeight: "600", fontSize: "15px" }}>Take the 3-Question Quiz</h4>
                  <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>Identify your preference by answering scenarios</p>
                </div>
              </button>

              <button className="option-card" onClick={() => setStep(33)}>
                <div className="option-icon">🤖</div>
                <div>
                  <h4 style={{ fontWeight: "600", fontSize: "15px" }}>Talk to AI Assistant</h4>
                  <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>Explain how you like studying and let Gemini classify it</p>
                </div>
              </button>
            </div>
          </div>
        )}

        {/* STEP 3 (Quiz): Interactive Questionnaire */}
        {step === 3 && (
          <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", color: "var(--text-muted)" }}>
              <span>Learning Assessment</span>
              <span>Question {currentQuestionIndex + 1} of {quizQuestions.length}</span>
            </div>
            <h3 style={{ fontSize: "18px", fontWeight: "600", color: "white" }}>
              {quizQuestions[currentQuestionIndex].text}
            </h3>
            <div className="options-grid">
              {quizQuestions[currentQuestionIndex].options.map((opt, i) => (
                <button
                  key={i}
                  className="option-card"
                  onClick={() => handleQuizAnswer(opt.style)}
                >
                  <div className="option-icon">{opt.emoji}</div>
                  <div style={{ fontSize: "14px" }}>{opt.text}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 33 (AI Chat): Direct AI Assessment */}
        {step === 33 && (
          <form onSubmit={handleAiClassification} className="fade-in" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <h2 style={{ fontSize: "22px", fontWeight: "700" }}>Describe How You Learn</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>
              Tell the AI assistant how you prefer to learn. For example: "I love color-coding my notes, drawing charts, and looking at blueprints. I get bored reading long paragraphs."
            </p>
            <div className="input-group">
              <label className="input-label">Your Preferences</label>
              <textarea
                className="text-input textarea-input"
                placeholder="Type your explanation here..."
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                required
                autoFocus
              />
            </div>
            <div style={{ display: "flex", gap: "12px" }}>
              <button
                type="button"
                className="btn"
                onClick={() => setStep(2)}
                disabled={isClassifying}
              >
                ← Back
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isClassifying}
              >
                {isClassifying ? (
                  <>
                    <span className="spinner" style={{ width: "16px", height: "16px", borderWidth: "2px" }} />
                    Analyzing Style...
                  </>
                ) : (
                  "Classify with AI →"
                )}
              </button>
            </div>
          </form>
        )}

        {/* STEP 4: Confirm Style Results */}
        {step === 4 && computedStyle && (
          <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: "24px", alignItems: "center", textAlign: "center" }}>
            <div className="profile-avatar">🎯</div>
            <div>
              <h2 style={{ fontSize: "24px", fontWeight: "700" }}>Classification Complete!</h2>
              <p style={{ color: "var(--text-muted)", fontSize: "14px", marginTop: "4px" }}>
                We've analyzed your responses. Your primary learning style is:
              </p>
            </div>

            <div className={`style-badge style-${computedStyle}`} style={{ fontSize: "16px", padding: "10px 24px" }}>
              {computedStyle === "visual" && "📊 Visual Learner"}
              {computedStyle === "textual" && "📖 Textual Learner"}
              {computedStyle === "auditory" && "🎧 Auditory Learner"}
              {computedStyle === "kinesthetic" && "🛠️ Kinesthetic Learner"}
            </div>

            <div className="glass-panel" style={{ padding: "16px", fontSize: "14px", color: "var(--text-muted)", width: "100%", background: "rgba(255,255,255,0.01)" }}>
              {classificationReason}
            </div>

            <p style={{ fontSize: "13px", color: "var(--text-dim)" }}>
              Don't worry, you can always switch your learning view anytime on the dashboard!
            </p>

            <button onClick={finalizeOnboarding} className="btn btn-primary" style={{ width: "100%", padding: "14px" }}>
              Enter Study Portal
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
