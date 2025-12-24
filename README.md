# AutoArch: Autonomous Neural Architecture Search System

**AutoArch** is an advanced, autonomous multi-agent research system powered by **Google Gemini 3.0 Pro**. It simulates a full AI research laboratory where specialized agents collaborate to iteratively design, experiment with, and analyze novel neural network architectures without human intervention.

![System Status](https://img.shields.io/badge/System-Autonomous-green)
![Model](https://img.shields.io/badge/Model-Gemini_3_Pro-blue)
![Grounding](https://img.shields.io/badge/Grounding-Google_Search-yellow)
![Execution](https://img.shields.io/badge/Code-Python_Execution-orange)

## 🚀 Key Features

*   **Autonomous Research Loop**: A stateful, self-correcting workflow that moves from hypothesis to paper generation automatically.
*   **Multi-Agent Swarm**: specialized persona agents (Director, Architect, Engineer, Analyst) working in concert.
*   **Real-World Grounding**: Uses **Google Search** to verify hypotheses against recent academic literature (2024-2025).
*   **Code-Based Reasoning**: Agents use **Python Code Execution** to verify tensor shapes, calculate parameter counts, and simulate training metrics mathematically.
*   **Multimodal Input**: The "Director" agent can analyze user-uploaded PDFs, images, or datasets to guide the research direction.
*   **Live Telemetry**: Real-time streaming of agent thoughts, code execution logs, architecture visualization, and training loss curves.

## 🧠 System Architecture & Agents

The system operates on a continuous feedback loop governed by the `App.tsx` orchestration engine.

### 1. Research Director 🧠
*   **Role**: Project lead and hypothesis generator.
*   **Capabilities**: Uses **Google Search** to find gaps in current literature.
*   **Output**: Formulates a falsifiable, scientific hypothesis (e.g., "Replacing LayerNorm with RMSNorm in the bottleneck will improve convergence by 15%").

### 2. Architecture Generator 📐
*   **Role**: Principal Architect.
*   **Capabilities**: Uses **Python** to verify mathematical consistency (dimensions, complexity) before "building".
*   **Output**: A structured JSON definition of the Neural Network (Layers, Parameters) via the `generate_architecture` tool.

### 3. Training Executor ⚙️
*   **Role**: HPC Engineer.
*   **Capabilities**: Uses **Python** to write and execute simulation scripts.
*   **Action**: It does not "hallucinate" numbers; it writes Python code to simulate loss curves based on architectural complexity and mathematical functions, providing a "digital twin" of the training process.

### 4. Performance Analyzer 🔎
*   **Role**: Data Scientist.
*   **Capabilities**: Analyzes raw logs from the Executor using statistical methods in Python.
*   **Output**: Determines if the hypothesis is **CONFIRMED** or **REJECTED**.

### 5. Knowledge Synthesizer 💡
*   **Role**: Senior Researcher.
*   **Capabilities**: Distills specific experiment results into timeless, generalizable principles.
*   **Output**: Saves validated principles to the persistent Knowledge Base.

### 6. Paper Writer 📝
*   **Role**: Lead Author.
*   **Trigger**: Activated upon "Breakthrough" detection or maximum iterations.
*   **Output**: Writes a comprehensive Markdown research paper citing real sources and the generated experimental data.

## 🛠️ Tech Stack

*   **Frontend**: React 19, TypeScript, Vite
*   **Styling**: Tailwind CSS, Lucide React (Icons)
*   **Visualization**: Recharts (Loss Curves)
*   **AI Engine**: Google GenAI SDK (`@google/genai`)
*   **Model**: `gemini-3-pro-preview`

## 📦 Installation & Setup

1.  **Clone the repository**:
    ```bash
    git clone https://github.com/RaheesAhmed/AUTO_ARCH.git
    cd AUTO_ARCH
    ```

2.  **Install dependencies**:
    ```bash
    npm install
    ```

3.  **Configure API Key**:
    *   You must have a Google Cloud Project with the Gemini API enabled.
    *   The app expects the API key to be available in the environment (e.g., `process.env.API_KEY` via Vite config or `.env`).

4.  **Run the application**:
    ```bash
    npm run dev
    ```

## 🎮 How to Use

1.  **Launch**: Open the web interface.
2.  **Optional Guidance**: Type a prompt in the input bar (e.g., "Focus on efficient vision transformers for mobile") or attach a PDF paper.
3.  **Start**: Click **INITIATE RUN**.
4.  **Observe**:
    *   Watch the **System Stream** for real-time agent thoughts and Python execution outputs.
    *   See the **Architecture Blueprint** update as designs are generated.
    *   Monitor **Training Metrics** on the chart.
5.  **Intervene**: You can inject new instructions or feedback into the chat bar at any time during the loop. The Director will pick this up in the next iteration.

## 📄 License

MIT License.
