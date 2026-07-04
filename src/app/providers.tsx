"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

export interface Flashcard {
  front: string;
  back: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
  conceptCategory: string;
}

export interface StudyDocument {
  id: string;
  title: string;
  rawText: string;
  summary: string;
  conceptGraph: string;
  speechText: string;
  quizzes: QuizQuestion[];
  flashcards: Flashcard[];
  createdAt: string;
}

interface StudyContextType {
  name: string;
  learningStyle: "visual" | "textual" | "auditory" | "kinesthetic" | null;
  documents: StudyDocument[];
  currentDocId: string | null;
  weakConcepts: string[];
  apiKey: string;
  demoMode: boolean;
  saveProfile: (name: string, style: "visual" | "textual" | "auditory" | "kinesthetic") => void;
  setLearningStyle: (style: "visual" | "textual" | "auditory" | "kinesthetic" | null) => void;
  addDocument: (doc: StudyDocument) => void;
  deleteDocument: (id: string) => void;
  setCurrentDocId: (id: string | null) => void;
  addWeakConcept: (concept: string) => void;
  removeWeakConcept: (concept: string) => void;
  clearProfile: () => void;
  setApiKey: (key: string) => void;
  setDemoMode: (val: boolean) => void;
}

const StudyContext = createContext<StudyContextType | undefined>(undefined);

export function StudyProvider({ children }: { children: React.ReactNode }) {
  const [name, setName] = useState<string>("");
  const [learningStyle, setLearningStyleState] = useState<"visual" | "textual" | "auditory" | "kinesthetic" | null>(null);
  const [documents, setDocuments] = useState<StudyDocument[]>([]);
  const [currentDocId, setCurrentDocId] = useState<string | null>(null);
  const [weakConcepts, setWeakConcepts] = useState<string[]>([]);
  const [apiKey, setApiKeyState] = useState<string>("");
  const [demoMode, setDemoModeState] = useState<boolean>(true);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load state from localStorage on mount
  useEffect(() => {
    try {
      const savedName = localStorage.getItem("study_buddy_name");
      const savedStyle = localStorage.getItem("study_buddy_style");
      const savedDocs = localStorage.getItem("study_buddy_docs");
      const savedWeak = localStorage.getItem("study_buddy_weak");
      const savedKey = localStorage.getItem("study_buddy_key");
      const savedDemo = localStorage.getItem("study_buddy_demo");

      if (savedName) setName(savedName);
      if (savedStyle) setLearningStyleState(savedStyle as any);
      if (savedDocs) {
        const parsedDocs = JSON.parse(savedDocs);
        setDocuments(parsedDocs);
        if (parsedDocs.length > 0) {
          setCurrentDocId(parsedDocs[0].id);
        }
      }
      if (savedWeak) setWeakConcepts(JSON.parse(savedWeak));
      if (savedKey) setApiKeyState(savedKey);
      if (savedDemo !== null) setDemoModeState(savedDemo === "true");
    } catch (e) {
      console.error("Failed to load state from localStorage", e);
    }
    setIsLoaded(true);
  }, []);

  // Save state helpers
  const saveProfile = (newName: string, newStyle: "visual" | "textual" | "auditory" | "kinesthetic") => {
    setName(newName);
    setLearningStyleState(newStyle);
    localStorage.setItem("study_buddy_name", newName);
    localStorage.setItem("study_buddy_style", newStyle);
  };

  const setLearningStyle = (style: "visual" | "textual" | "auditory" | "kinesthetic" | null) => {
    setLearningStyleState(style);
    if (style) {
      localStorage.setItem("study_buddy_style", style);
    } else {
      localStorage.removeItem("study_buddy_style");
    }
  };

  const addDocument = (doc: StudyDocument) => {
    const updated = [doc, ...documents];
    setDocuments(updated);
    setCurrentDocId(doc.id);
    localStorage.setItem("study_buddy_docs", JSON.stringify(updated));
  };

  const deleteDocument = (id: string) => {
    const updated = documents.filter((d) => d.id !== id);
    setDocuments(updated);
    localStorage.setItem("study_buddy_docs", JSON.stringify(updated));
    if (currentDocId === id) {
      setCurrentDocId(updated.length > 0 ? updated[0].id : null);
    }
  };

  const addWeakConcept = (concept: string) => {
    if (!concept || weakConcepts.includes(concept)) return;
    const updated = [...weakConcepts, concept];
    setWeakConcepts(updated);
    localStorage.setItem("study_buddy_weak", JSON.stringify(updated));
  };

  const removeWeakConcept = (concept: string) => {
    const updated = weakConcepts.filter((c) => c !== concept);
    setWeakConcepts(updated);
    localStorage.setItem("study_buddy_weak", JSON.stringify(updated));
  };

  const setApiKey = (key: string) => {
    setApiKeyState(key);
    localStorage.setItem("study_buddy_key", key);
    if (key.trim()) {
      setDemoModeState(false);
      localStorage.setItem("study_buddy_demo", "false");
    }
  };

  const setDemoMode = (val: boolean) => {
    setDemoModeState(val);
    localStorage.setItem("study_buddy_demo", val ? "true" : "false");
  };

  const clearProfile = () => {
    setName("");
    setLearningStyleState(null);
    setDocuments([]);
    setCurrentDocId(null);
    setWeakConcepts([]);
    localStorage.removeItem("study_buddy_name");
    localStorage.removeItem("study_buddy_style");
    localStorage.removeItem("study_buddy_docs");
    localStorage.removeItem("study_buddy_weak");
  };

  if (!isLoaded) {
    return null; // Prevent hydration mismatch
  }

  return (
    <StudyContext.Provider
      value={{
        name,
        learningStyle,
        documents,
        currentDocId,
        weakConcepts,
        apiKey,
        demoMode,
        saveProfile,
        setLearningStyle,
        addDocument,
        deleteDocument,
        setCurrentDocId,
        addWeakConcept,
        removeWeakConcept,
        clearProfile,
        setApiKey,
        setDemoMode,
      }}
    >
      {children}
    </StudyContext.Provider>
  );
}

export function useStudy() {
  const context = useContext(StudyContext);
  if (context === undefined) {
    throw new Error("useStudy must be used within a StudyProvider");
  }
  return context;
}
