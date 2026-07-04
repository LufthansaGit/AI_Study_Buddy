import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

// Standard mock data for Demo Mode
const getDemoData = (text: string) => {
  const lowercaseText = text.toLowerCase();
  
  // Custom mock data for Photosynthesis
  if (lowercaseText.includes("photosynthesis") || lowercaseText.includes("plant") || lowercaseText.includes("chloroplast")) {
    return {
      title: "Photosynthesis & Cellular Energy",
      summary: `### Overview of Photosynthesis
Photosynthesis is the chemical process by which green plants, algae, and some bacteria convert light energy into chemical energy (glucose), using water and carbon dioxide.

### The Two Core Phases:
1. **Light-Dependent Reactions**: 
   - Occurs inside the **Thylakoid Membrane** of the chloroplast.
   - Chlorophyll absorbs solar radiation, splitting water molecules ($H_2O$) into oxygen ($O_2$), protons, and electrons.
   - Generates energy carriers **ATP** and **NADPH**.
2. **Light-Independent Reactions (Calvin Cycle)**:
   - Occurs in the **Stroma** of the chloroplast.
   - Uses the ATP and NADPH from the light stage along with carbon dioxide ($CO_2$) to build G3P (a 3-carbon sugar), which later forms glucose.

### Key Chemical Formula:
$$6CO_2 + 6H_2O + \\text{light} \\rightarrow C_6H_{12}O_6 + 6O_2$$`,
      conceptGraph: `graph TD
    A[Photosynthesis] --> B[Light Reactions]
    A --> C[Calvin Cycle]
    B --> D[Thylakoid Membrane]
    B --> E[Produces ATP & NADPH]
    B --> F[Splits H2O into O2]
    C --> G[Stromal Fluid]
    C --> H[Uses ATP & NADPH]
    C --> I[Fixes CO2 into Glucose]
    E --> H`,
      speechText: "Welcome to your audio summary on photosynthesis. Think of photosynthesis as a plant's solar-powered kitchen. Inside the leaf cells, there are tiny green structures called chloroplasts. In the first phase, the light reactions, chlorophyll catches sunlight to split water molecules. This releases oxygen into the air and stores energetic chemical tokens. In the second phase, the Calvin Cycle, the plant uses those energy tokens to cook carbon dioxide gas into solid glucose sugar. This sugar is the plant's food, allowing it to grow and sustain life on Earth.",
      quizzes: [
        {
          question: "Where do the light-dependent reactions of photosynthesis take place?",
          options: ["In the Stroma", "Inside the Thylakoid Membrane", "In the Mitochondria", "In the Cytoplasm"],
          correctAnswerIndex: 1,
          explanation: "The light-dependent reactions occur in the thylakoid membranes of chloroplasts, where chlorophyll is housed to absorb solar energy.",
          conceptCategory: "Light Reactions Location"
        },
        {
          question: "Which of the following is a direct product of the light reactions used in the Calvin Cycle?",
          options: ["Carbon Dioxide", "Water", "NADPH", "Glucose"],
          correctAnswerIndex: 2,
          explanation: "NADPH and ATP are produced during the light reactions and serve as energy carriers that power the carbon-fixation stage of the Calvin Cycle.",
          conceptCategory: "Energy Carriers"
        },
        {
          question: "What is the primary output of the Calvin Cycle that is used to build glucose?",
          options: ["Oxygen", "G3P (3-Carbon Sugar)", "Carbon Dioxide", "Water"],
          correctAnswerIndex: 1,
          explanation: "The Calvin cycle directly produces Glyceraldehyde 3-phosphate (G3P), which plants then synthesize into glucose and other carbohydrates.",
          conceptCategory: "Calvin Cycle Output"
        }
      ],
      flashcards: [
        { front: "Thylakoid Membrane", back: "The internal membrane of chloroplasts where light-dependent reactions occur." },
        { front: "Stroma", back: "The fluid-filled space surrounding the thylakoids where the Calvin Cycle fixes carbon dioxide." },
        { front: "Chlorophyll", back: "The primary green pigment in plants that absorbs light energy for photosynthesis." },
        { front: "Calvin Cycle", back: "The second phase of photosynthesis that uses ATP and NADPH to convert CO2 into glucose." }
      ]
    };
  }

  // Default generic fallback mock data
  return {
    title: "Document Study Sheet",
    summary: `### Core Concepts & Takeaways
Based on your uploaded content, here are the main structured takeaways:

* **Key Subject Matter**: The document discusses the fundamental properties, structures, and processes of the uploaded topic.
* **Important Terms**: Key terms have been highlighted for memorization.
* **Process Flow**: The underlying mechanics involve inputs leading to transformation and logical output.

### Essential Points
1. **Primary Component**: The main idea acts as a hub for secondary explanations.
2. **Dynamic Relationships**: Changes in variables affect the overall structure as outlined.`,
    conceptGraph: `graph TD
    A[Core Subject] --> B[Primary Concept]
    A --> C[Secondary Concept]
    B --> D[Detail Panel A]
    C --> E[Detail Panel B]`,
    speechText: "Here is your audio summary. The text you uploaded details the core subject, starting with the primary concept and building out secondary concepts. It covers structural details, showing how input processes affect final outputs. Take note of the main definitions highlighted in your textual notes.",
    quizzes: [
      {
        question: "What is the primary relationship described in the uploaded text?",
        options: ["Input variables directly cause output results", "There is no relationship", "The processes run in reverse", "The components are completely independent"],
        correctAnswerIndex: 0,
        explanation: "The text explains a process flow where inputs undergo transformation to yield direct results.",
        conceptCategory: "Process Mechanics"
      },
      {
        question: "Which of the following is highlighted as a primary component?",
        options: ["The secondary detail", "The core main idea", "The external factors", "The background noise"],
        correctAnswerIndex: 1,
        explanation: "The core main idea serves as the central anchor for all other supporting details.",
        conceptCategory: "Main Subject Anchor"
      }
    ],
    flashcards: [
      { front: "Core Subject", back: "The main focus of the uploaded reading material." },
      { front: "Process Flow", back: "The sequence of steps that explains how the system works." }
    ]
  };
};


// ── Helpers ────────────────────────────────────────────────────────────────

/** Retry a promise-returning fn up to `maxRetries` times with exponential backoff. */
async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  baseDelayMs = 1000
): Promise<T> {
  let lastError: any;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;
      const is503 =
        err?.message?.includes("503") ||
        err?.message?.includes("Service Unavailable") ||
        err?.status === 503;
      // Only retry on 503 / overload errors
      if (!is503 || attempt === maxRetries) break;
      const delay = baseDelayMs * Math.pow(2, attempt); // 1s, 2s, 4s
      console.warn(`Gemini overloaded (attempt ${attempt + 1}). Retrying in ${delay}ms...`);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastError;
}

/** Build a Gemini model, trying preferred first then fallback. */
function getModel(genAI: GoogleGenerativeAI, preferredModel: string, fallbackModel: string, mimeType = "application/json") {
  // We return a factory so callers can swap models on 503
  return {
    preferred: genAI.getGenerativeModel({ model: preferredModel, generationConfig: { responseMimeType: mimeType } }),
    fallback:  genAI.getGenerativeModel({ model: fallbackModel,  generationConfig: { responseMimeType: mimeType } }),
  };
}

// ── Route ──────────────────────────────────────────────────────────────────

export async function POST(req: Request) {
  try {
    const { action, text, style, weakConcepts, apiKey, demoMode, imageBase64, imageMimeType } = await req.json();

    // If client requested demo mode, or no API Key is configured, use Mock Fallbacks
    const activeKey = apiKey || process.env.GEMINI_API_KEY;
    const useDemo = demoMode || !activeKey;

    if (useDemo) {
      if (action === "classify") {
        return NextResponse.json({
          style: text.toLowerCase().includes("diagram") || text.toLowerCase().includes("map")
            ? "visual"
            : text.toLowerCase().includes("sound") || text.toLowerCase().includes("listen")
            ? "auditory"
            : text.toLowerCase().includes("practice") || text.toLowerCase().includes("quiz")
            ? "kinesthetic"
            : "textual",
          explanation: "Determined style by identifying preference keywords in your response."
        });
      }
      const demoResult = getDemoData(text || "Photosynthesis");
      return NextResponse.json(demoResult);
    }

    // ── Live Gemini API ────────────────────────────────────────────────────
    const genAI = new GoogleGenerativeAI(activeKey);
    const { preferred, fallback } = getModel(genAI, "gemini-2.5-flash", "gemini-1.5-flash");

    /** Plain text generation with retry + fallback */
    async function generate(prompt: string): Promise<string> {
      const tryModel = async (model: ReturnType<GoogleGenerativeAI["getGenerativeModel"]>) => {
        const res = await model.generateContent(prompt);
        return res.response.text() || "{}";
      };
      try {
        return await withRetry(() => tryModel(preferred));
      } catch (err: any) {
        if (err?.message?.includes("503") || err?.message?.includes("Service Unavailable")) {
          console.warn("gemini-2.5-flash unavailable, switching to gemini-1.5-flash...");
          return await withRetry(() => tryModel(fallback), 2, 500);
        }
        throw err;
      }
    }

    /** Vision generation — sends image + text prompt to Gemini multimodal API */
    async function generateWithVision(prompt: string, b64: string, mime: string): Promise<string> {
      const imagePart = { inlineData: { data: b64, mimeType: mime } };
      const tryModel = async (model: ReturnType<GoogleGenerativeAI["getGenerativeModel"]>) => {
        const res = await model.generateContent([imagePart, { text: prompt }]);
        return res.response.text() || "{}";
      };
      try {
        return await withRetry(() => tryModel(preferred));
      } catch (err: any) {
        if (err?.message?.includes("503") || err?.message?.includes("Service Unavailable")) {
          console.warn("Vision: gemini-2.5-flash unavailable, switching to gemini-1.5-flash...");
          return await withRetry(() => tryModel(fallback), 2, 500);
        }
        throw err;
      }
    }

    if (action === "classify") {
      const prompt = `You are an educational psychology classifier. Based on this student response, classify their preferred learning style into ONE of these strings: 'visual', 'textual', 'auditory', 'kinesthetic'.
        
        Student response: "${text}"
        
        Provide the response strictly as a JSON object with two fields:
        {
          "style": "visual" | "textual" | "auditory" | "kinesthetic",
          "explanation": "a short 1-sentence reason why"
        }`;

      const responseText = await generate(prompt);
      return NextResponse.json(JSON.parse(responseText.trim()));
    }

    // ── Full study-material generation ─────────────────────────────────────
    const weakConceptsPrompt = weakConcepts && weakConcepts.length > 0
      ? `\nIMPORTANT: The student has recently struggled with these concepts: ${weakConcepts.join(", ")}. Include targeted practice questions addressing these weak points.`
      : "";

    const mainPrompt = `You are an expert AI Study Buddy. Analyze the following educational content and produce customized study materials tailored to different learning styles.
    
    ${imageBase64
      ? "The student has uploaded an IMAGE of their study material (e.g. a textbook page, handwritten notes, whiteboard, or lecture slide). Read ALL text and content visible in the image, understand the topic, then generate the study materials below."
      : `Source Text:\n\"\"\"\n${text.slice(0, 12000)}\n\"\"\"`
    }
    ${weakConceptsPrompt}

    Return a single JSON object matching this schema exactly:
    {
      "title": "A short, descriptive, engaging title for this content",
      "summary": "Highly structured study notes in Markdown format, with headers, bullet points, key terms in bold, and clear lists.",
      "conceptGraph": "A valid Mermaid.js graph starting with 'graph TD'. Extract 5-10 key concepts and show how they logically connect. Keep node labels short (1-3 words) in square brackets, e.g., A[Photosynthesis] --> B[Light Reactions]. Avoid parentheses or HTML in node labels.",
      "speechText": "A conversational spoken-style summary script in prose as if a teacher is explaining the topic directly. No markdown, no lists, no asterisks.",
      "quizzes": [
        {
          "question": "A clear multiple-choice question",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correctAnswerIndex": 0,
          "explanation": "Why the correct option is right",
          "conceptCategory": "Concept name"
        }
      ],
      "flashcards": [
        { "front": "Key term or question", "back": "Definition or answer" }
      ]
    }
    
    Output ONLY valid JSON. No markdown wrappers around the JSON.`;

    // Use vision if an image was uploaded, otherwise plain text
    const responseText = imageBase64
      ? await generateWithVision(mainPrompt, imageBase64, imageMimeType)
      : await generate(mainPrompt);

    const parsedData = JSON.parse(responseText.trim());
    return NextResponse.json(parsedData);

  } catch (error: any) {
    console.error("Gemini API Error:", error);

    // Detect 503 for a friendlier client message
    const is503 =
      error?.message?.includes("503") ||
      error?.message?.includes("Service Unavailable");

    const message = is503
      ? "The Gemini AI service is temporarily overloaded (503). We already retried several times. Please wait 30 seconds and try again, or switch to Demo Mode."
      : error.message || "Failed to process AI content";

    return NextResponse.json({ error: message }, { status: is503 ? 503 : 500 });
  }
}

