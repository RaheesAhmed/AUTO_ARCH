import { GoogleGenAI, FunctionDeclaration, Type, Tool, GenerateContentResponse } from "@google/genai";
import { AgentRole, AgentResponse } from "../types";
import { AGENT_PROMPTS, MODEL_NAME } from "../constants";

// Initialize Gemini Client
// We assume process.env.API_KEY is available as per instructions
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- Tool Definitions ---

export const generateArchitectureTool: FunctionDeclaration = {
  name: "generate_architecture",
  description: "Defines a new neural network architecture structure.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      name: { type: Type.STRING, description: "Creative name for the architecture" },
      description: { type: Type.STRING, description: "Short description of the architectural innovation" },
      layers: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            type: { type: Type.STRING, enum: ["Conv2D", "Dense", "LSTM", "Attention", "Dropout", "SwiGLU"] },
            params: { 
              type: Type.OBJECT, 
              properties: {
                units: { type: Type.NUMBER },
                filters: { type: Type.NUMBER },
                kernelSize: { type: Type.NUMBER },
                rate: { type: Type.NUMBER }
              }
            }
          }
        }
      }
    },
    required: ["name", "description", "layers"]
  }
};

export const savePrincipleTool: FunctionDeclaration = {
  name: "save_principle",
  description: "Saves a discovered research principle to the knowledge base.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      principle: { type: Type.STRING, description: "The concise principle discovered." },
      confidence: { type: Type.NUMBER, description: "Confidence score 0-1" }
    },
    required: ["principle"]
  }
};

// --- Service Functions ---

/**
 * Calls a Gemini Agent with streaming and tool support (Search + Code Execution).
 */
export const callAgentStream = async (
  role: AgentRole,
  context: string,
  userFiles: File[] = [],
  customTools: FunctionDeclaration[] = [],
  onChunk: (text: string) => void
): Promise<AgentResponse> => {
  
  const systemInstruction = AGENT_PROMPTS[role];

  // Configure Tools
  const tools: Tool[] = [];
  
  // 1. Custom Function Tools
  if (customTools.length > 0) {
    tools.push({ functionDeclarations: customTools });
  }

  // 2. Google Search Grounding (Available for Director, Analyzer, Writer, Synthesizer)
  if ([AgentRole.DIRECTOR, AgentRole.ANALYZER, AgentRole.WRITER, AgentRole.SYNTHESIZER].includes(role)) {
    tools.push({ googleSearch: {} });
  }

  // 3. Code Execution (Available for Generator, Executor, Analyzer)
  if ([AgentRole.GENERATOR, AgentRole.EXECUTOR, AgentRole.ANALYZER].includes(role)) {
    tools.push({ codeExecution: {} });
  }

  // Prepare Contents
  const parts: any[] = [{ text: `CONTEXT:\n${context}\n\nTASK:\nPerform your role as defined in system instructions.` }];
  
  // Handle File Inputs (Images/PDFs) for multimodality
  for (const file of userFiles) {
    const base64 = await fileToGenerativePart(file);
    parts.push(base64);
  }

  try {
    const responseStream = await ai.models.generateContentStream({
      model: MODEL_NAME,
      contents: [{ role: 'user', parts }],
      config: {
        systemInstruction,
        temperature: 0.7,
        tools: tools.length > 0 ? tools : undefined,
      }
    });

    let fullText = "";
    let executableCode = "";
    let codeExecutionResult = undefined;
    let groundingChunks: any[] = [];
    let functionCalls: any[] = [];

    for await (const chunk of responseStream) {
      // 1. Text
      const text = chunk.text;
      if (text) {
        fullText += text;
        onChunk(fullText); // Stream text update to UI
      }

      // 2. Executable Code (Python)
      // The SDK structures this inside candidates usually, we need to extract from parts
      const parts = chunk.candidates?.[0]?.content?.parts || [];
      for (const part of parts) {
        if (part.executableCode) {
            executableCode += part.executableCode.code + "\n";
        }
        if (part.codeExecutionResult) {
            codeExecutionResult = part.codeExecutionResult;
        }
        if (part.functionCall) {
            functionCalls.push(part.functionCall);
        }
      }

      // 3. Grounding Metadata
      const groundingMeta = chunk.candidates?.[0]?.groundingMetadata;
      if (groundingMeta?.groundingChunks) {
        groundingChunks = [...groundingChunks, ...groundingMeta.groundingChunks];
      }
    }

    return {
      text: fullText,
      executableCode: executableCode || undefined,
      codeExecutionResult: codeExecutionResult,
      groundingChunks: groundingChunks.length > 0 ? groundingChunks : undefined,
      functionCalls
    };

  } catch (error) {
    console.error(`Error calling agent ${role}:`, error);
    return { text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}` };
  }
};

// Helper for file conversion
async function fileToGenerativePart(file: File): Promise<{ inlineData: { data: string; mimeType: string } }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve({
        inlineData: {
          data: base64String,
          mimeType: file.type,
        },
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
