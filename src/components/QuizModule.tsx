"use client";

import React, { useState } from "react";
import { useStudy, QuizQuestion, Flashcard } from "@/app/providers";

interface QuizModuleProps {
  quizzes: QuizQuestion[];
  flashcards: Flashcard[];
}

export default function QuizModule({ quizzes, flashcards }: QuizModuleProps) {
  const { addWeakConcept, removeWeakConcept, weakConcepts } = useStudy();
  const [activeTab, setActiveTab] = useState<"flashcards" | "quiz">("flashcards");
  
  // Flashcard states
  const [currentCardIdx, setCurrentCardIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Quiz states
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedOptionIdx, setSelectedOptionIdx] = useState<number | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  // Reset Flashcards
  const nextCard = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentCardIdx((prev) => (prev + 1) % flashcards.length);
    }, 150);
  };

  const prevCard = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentCardIdx((prev) => (prev - 1 + flashcards.length) % flashcards.length);
    }, 150);
  };

  // Reset Quiz
  const resetQuiz = () => {
    setCurrentQuestionIdx(0);
    setSelectedOptionIdx(null);
    setIsSubmitted(false);
    setScore(0);
    setQuizFinished(false);
  };

  // Handle Option Click
  const handleOptionClick = (idx: number) => {
    if (isSubmitted) return;
    setSelectedOptionIdx(idx);
  };

  // Submit Answer
  const submitAnswer = () => {
    if (selectedOptionIdx === null || isSubmitted) return;

    setIsSubmitted(true);
    const currentQuestion = quizzes[currentQuestionIdx];
    const isCorrect = selectedOptionIdx === currentQuestion.correctAnswerIndex;

    if (isCorrect) {
      setScore((prev) => prev + 1);
      // Remove from weak areas if they get it right
      removeWeakConcept(currentQuestion.conceptCategory);
    } else {
      // Add to weak areas if they get it wrong
      addWeakConcept(currentQuestion.conceptCategory);
    }
  };

  // Next Question
  const nextQuestion = () => {
    setSelectedOptionIdx(null);
    setIsSubmitted(false);
    
    if (currentQuestionIdx < quizzes.length - 1) {
      setCurrentQuestionIdx((prev) => prev + 1);
    } else {
      setQuizFinished(true);
    }
  };

  if (quizzes.length === 0 && flashcards.length === 0) {
    return (
      <div className="glass-panel" style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>
        No interactive practice items available for this file.
      </div>
    );
  }

  return (
    <div className="kinesthetic-container fade-in">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h3 style={{ fontSize: "18px", fontWeight: "600", color: "white" }}>Interactive Practice</h3>
          <p style={{ color: "var(--text-muted)", fontSize: "14px", marginTop: "4px" }}>
            Test your knowledge by reviewing active cards or taking multiple-choice questions.
          </p>
        </div>
        
        {/* Toggle Mode */}
        <div className="activity-switcher" style={{ background: "rgba(255,255,255,0.02)", padding: "4px", borderRadius: "8px", border: "1px solid var(--glass-border)" }}>
          <button
            className={`btn`}
            style={{ 
              padding: "6px 12px", 
              fontSize: "12px", 
              borderRadius: "6px",
              background: activeTab === "flashcards" ? "var(--primary)" : "transparent",
              border: "none",
              boxShadow: activeTab === "flashcards" ? "var(--shadow-glow)" : "none"
            }}
            onClick={() => setActiveTab("flashcards")}
          >
            🃏 Flashcards
          </button>
          <button
            className={`btn`}
            style={{ 
              padding: "6px 12px", 
              fontSize: "12px", 
              borderRadius: "6px",
              background: activeTab === "quiz" ? "var(--primary)" : "transparent",
              border: "none",
              boxShadow: activeTab === "quiz" ? "var(--shadow-glow)" : "none"
            }}
            onClick={() => setActiveTab("quiz")}
          >
            📝 Multiple-Choice Quiz
          </button>
        </div>
      </div>

      {/* FLASHCARDS INTERFACE */}
      {activeTab === "flashcards" && flashcards.length > 0 && (
        <div className="flashcards-wrapper">
          <div 
            className={`flashcard ${isFlipped ? "flipped" : ""}`}
            onClick={() => setIsFlipped(!isFlipped)}
          >
            <div className="flashcard-inner">
              <div className="flashcard-front">
                <span className="card-label">Front of Card</span>
                <p className="card-text">{flashcards[currentCardIdx].front}</p>
                <span className="card-hint">Click to Reveal Answer ⤾</span>
              </div>
              <div className="flashcard-back">
                <span className="card-label" style={{ color: "var(--secondary)" }}>Explanation / Back</span>
                <p className="card-text">{flashcards[currentCardIdx].back}</p>
                <span className="card-hint">Click to Flip Back ⤾</span>
              </div>
            </div>
          </div>

          <div className="card-nav">
            <button className="btn" onClick={prevCard}>◀ Prev</button>
            <span>Card {currentCardIdx + 1} of {flashcards.length}</span>
            <button className="btn" onClick={nextCard}>Next ▶</button>
          </div>
        </div>
      )}

      {/* QUIZ INTERFACE */}
      {activeTab === "quiz" && quizzes.length > 0 && (
        <div className="quiz-wrapper">
          {!quizFinished ? (
            <>
              <div className="quiz-header">
                <span>Question {currentQuestionIdx + 1} of {quizzes.length}</span>
                <span>Score: {score}/{currentQuestionIdx + (isSubmitted ? 1 : 0)}</span>
              </div>
              
              {/* Progress Bar */}
              <div className="quiz-progress-bar">
                <div 
                  className="quiz-progress-fill" 
                  style={{ width: `${((currentQuestionIdx) / quizzes.length) * 100}%` }}
                />
              </div>

              <div className="glass-panel quiz-question-card glowing-primary">
                <p className="quiz-question">{quizzes[currentQuestionIdx].question}</p>
                
                <div className="quiz-options">
                  {quizzes[currentQuestionIdx].options.map((option, idx) => {
                    const isCorrect = idx === quizzes[currentQuestionIdx].correctAnswerIndex;
                    const isSelected = idx === selectedOptionIdx;
                    
                    let optionClass = "";
                    if (isSubmitted) {
                      if (isCorrect) optionClass = "correct";
                      else if (isSelected) optionClass = "incorrect";
                    }

                    return (
                      <button
                        key={idx}
                        className={`quiz-option ${optionClass}`}
                        style={{
                          borderColor: isSelected && !isSubmitted ? "var(--primary)" : undefined,
                          background: isSelected && !isSubmitted ? "rgba(139, 92, 246, 0.05)" : undefined,
                        }}
                        onClick={() => handleOptionClick(idx)}
                        disabled={isSubmitted}
                      >
                        <span style={{
                          width: "24px",
                          height: "24px",
                          borderRadius: "50%",
                          background: isSelected ? "var(--primary)" : "rgba(255,255,255,0.05)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "12px",
                          fontWeight: "700"
                        }}>
                          {String.fromCharCode(65 + idx)}
                        </span>
                        {option}
                      </button>
                    );
                  })}
                </div>

                {isSubmitted && (
                  <div className="quiz-feedback">
                    <p style={{ fontWeight: "700", color: selectedOptionIdx === quizzes[currentQuestionIdx].correctAnswerIndex ? "var(--success)" : "var(--danger)", marginBottom: "6px" }}>
                      {selectedOptionIdx === quizzes[currentQuestionIdx].correctAnswerIndex ? "✓ Correct!" : "✗ Incorrect"}
                    </p>
                    <p>{quizzes[currentQuestionIdx].explanation}</p>
                    <p style={{ fontSize: "11px", color: "var(--text-dim)", marginTop: "10px", textTransform: "uppercase" }}>
                      Concept Category: {quizzes[currentQuestionIdx].conceptCategory}
                    </p>
                  </div>
                )}

                <div style={{ marginTop: "24px", display: "flex", justifyContent: "flex-end" }}>
                  {!isSubmitted ? (
                    <button
                      className="btn btn-primary"
                      onClick={submitAnswer}
                      disabled={selectedOptionIdx === null}
                    >
                      Submit Answer
                    </button>
                  ) : (
                    <button className="btn btn-primary" onClick={nextQuestion}>
                      {currentQuestionIdx < quizzes.length - 1 ? "Next Question →" : "See Results"}
                    </button>
                  )}
                </div>
              </div>
            </>
          ) : (
            // Quiz Finish Panel
            <div className="glass-panel" style={{ padding: "40px", textAlign: "center", display: "flex", flexDirection: "column", gap: "20px", alignItems: "center" }}>
              <div className="profile-avatar" style={{ background: "linear-gradient(135deg, var(--success) 0%, #059669 100%)", boxShadow: "0 0 15px rgba(16, 185, 129, 0.3)" }}>
                🏁
              </div>
              <h2 style={{ fontSize: "24px", fontWeight: "700" }}>Quiz Completed!</h2>
              <p style={{ color: "var(--text-muted)", fontSize: "15px" }}>
                You scored <strong style={{ color: "white", fontSize: "20px" }}>{score} out of {quizzes.length}</strong>!
              </p>
              
              <div className="quiz-progress-bar" style={{ maxWidth: "300px" }}>
                <div className="quiz-progress-fill" style={{ width: `${(score / quizzes.length) * 100}%`, background: "var(--success)" }} />
              </div>

              {weakConcepts.length > 0 && (
                <div style={{ width: "100%", textAlign: "left", marginTop: "12px" }}>
                  <p style={{ fontSize: "13px", fontWeight: "700", textTransform: "uppercase", color: "var(--danger)", marginBottom: "8px" }}>
                    Needs Review:
                  </p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                    {weakConcepts.map((concept, idx) => (
                      <span key={idx} className="style-badge style-kinesthetic" style={{ background: "rgba(239, 68, 68, 0.15)", color: "#f87171", border: "1px solid rgba(239, 68, 68, 0.3)" }}>
                        {concept}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <button className="btn btn-primary" onClick={resetQuiz} style={{ marginTop: "12px" }}>
                Retake Quiz
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
