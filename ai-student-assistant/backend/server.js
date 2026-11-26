
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

const PORT = process.env.PORT || 5000;

// Ollama configuration
const OLLAMA_URL =
    process.env.OLLAMA_URL || "http://localhost:11434";

const OLLAMA_MODEL =
    process.env.OLLAMA_MODEL || "qwen2.5:3b";




app.use(cors({
    origin: "http://localhost:5173"
}));

app.use(express.json({
    limit: "20kb"
}));




const profiles = [
    {
        subject: "Programming",
        role: "Programming Tutor",
        format: "Concept explanation, code example, and practice question.",
        requirement: "Explain a programming concept and provide a code example."
    },
    {
        subject: "Mathematics",
        role: "Mathematics Tutor",
        format: "Problem solution with each calculation step explained.",
        requirement: "Solve a problem and explain each calculation step."
    },
    {
        subject: "Database Systems",
        role: "Database Tutor",
        format: "Database concept explanation and SQL example.",
        requirement: "Explain a database concept and provide an SQL example."
    },
    {
        subject: "Networking",
        role: "Networking Tutor",
        format: "Networking concept explanation and practical scenario.",
        requirement: "Explain a networking concept using a practical scenario."
    },
    {
        subject: "Software Engineering",
        role: "Software Engineering Mentor",
        format: "Principle explanation and practical project example.",
        requirement: "Explain a software engineering principle and provide a project example."
    },
    {
        subject: "Cybersecurity",
        role: "Cybersecurity Learning Assistant",
        format: "Security threat explanation and prevention measures.",
        requirement: "Explain a security threat and recommend prevention measures."
    },
    {
        subject: "Mobile Development",
        role: "Mobile Development Tutor",
        format: "Mobile development concept and implementation steps.",
        requirement: "Explain a mobile development concept and implementation steps."
    },
    {
        subject: "Web Development",
        role: "Web Development Tutor",
        format: "Web development concept and implementation example.",
        requirement: "Explain a web development concept and provide an implementation example."
    }
];




function getProfile(studentId) {

    const total = studentId
        .toUpperCase()
        .split("")
        .reduce((sum, character) => {
            return sum + character.charCodeAt(0);
        }, 0);

    return profiles[total % profiles.length];

}




function buildPrompt(studentId, profile, question, promptMode) {

    if (promptMode === "basic") {

        return `
You are a helpful AI assistant.

Student ID: ${studentId}

Subject: ${profile.subject}

Question:
${question}
`;

    }

    return `
You are a ${profile.role}.

STUDENT INFORMATION:
Student Assignment Identifier: ${studentId}
Assigned Academic Subject: ${profile.subject}

YOUR TASK:
${profile.requirement}

STUDENT QUESTION:
${question}

RESPONSE FORMAT:
${profile.format}

INSTRUCTIONS:
1. Use simple and understandable language.
2. Explain the concept clearly.
3. Provide a practical example whenever appropriate.
4. Follow the required response format.
5. Do not invent facts, statistics, or references.
6. If you are uncertain, clearly state your uncertainty.
7. Encourage the student to understand the answer instead of simply copying it.
`;

}




app.get("/", (req, res) => {

    res.json({
        success: true,
        message: "AI Student Assistant Backend is running.",
        aiProvider: "Ollama",
        model: OLLAMA_MODEL
    });

});




app.get("/api/health", async (req, res) => {

    try {

        const response = await fetch(
            `${OLLAMA_URL}/api/tags`
        );

        if (!response.ok) {
            throw new Error("Ollama is not responding.");
        }

        const data = await response.json();

        const models = data.models || [];

        const modelInstalled = models.some(
            model => model.name === OLLAMA_MODEL
        );

        res.json({
            success: true,
            ollamaConnected: true,
            model: OLLAMA_MODEL,
            modelInstalled: modelInstalled,
            availableModels: models.map(model => model.name)
        });

    } catch (error) {

        console.error("Ollama Health Check Error:", error.message);

        res.status(503).json({
            success: false,
            ollamaConnected: false,
            message: "Cannot connect to Ollama. Make sure Ollama is installed and running."
        });

    }

});




app.post("/api/ask", async (req, res) => {

    try {

        const { studentId, question, promptMode } = req.body;

        // Validate student ID

        if (
            typeof studentId !== "string" ||
            !studentId.trim()
        ) {

            return res.status(400).json({
                success: false,
                message: "Please enter your student ID."
            });

        }

        if (studentId.trim().length > 50) {

            return res.status(400).json({
                success: false,
                message: "Student ID is too long."
            });

        }

        // Validate question

        if (
            typeof question !== "string" ||
            !question.trim()
        ) {

            return res.status(400).json({
                success: false,
                message: "Please enter a question."
            });

        }

        if (question.length > 2000) {

            return res.status(400).json({
                success: false,
                message: "Your question must not exceed 2000 characters."
            });

        }

        // Validate prompt mode

        if (
            promptMode !== "basic" &&
            promptMode !== "improved"
        ) {

            return res.status(400).json({
                success: false,
                message: "Invalid prompt mode."
            });

        }

        // Recalculate the profile on the backend.
        // Do not trust a profile supplied by React.

        const cleanStudentId = studentId.trim();

        const profile = getProfile(cleanStudentId);

        // Build the prompt

        const prompt = buildPrompt(
            cleanStudentId,
            profile,
            question.trim(),
            promptMode
        );

        console.log("----------------------------------");
        console.log("AI Request Received");
        console.log("Student ID:", cleanStudentId);
        console.log("Assigned Subject:", profile.subject);
        console.log("Prompt Mode:", promptMode);
        console.log("AI Model:", OLLAMA_MODEL);
        console.log("----------------------------------");

        // Request timeout: 120 seconds
        // Local models may need extra time to generate responses.

        const controller = new AbortController();

        const timeout = setTimeout(() => {
            controller.abort();
        }, 120000);

        let aiResponse;

        try {

            // Send request to local Ollama API

            aiResponse = await fetch(
                `${OLLAMA_URL}/api/chat`,
                {

                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({

                        model: OLLAMA_MODEL,

                        messages: [
                            {
                                role: "system",
                                content: "You are a helpful AI assistant. Provide educational and understandable responses. Follow the instructions in the user's prompt."
                            },
                            {
                                role: "user",
                                content: prompt
                            }
                        ],

                        stream: false,

                        options: {
                            temperature: 0.7
                        }

                    }),

                    signal: controller.signal

                }
            );

        } finally {

            clearTimeout(timeout);

        }

        // Handle unsuccessful Ollama responses

        if (!aiResponse.ok) {

            const errorText = await aiResponse.text();

            console.error(
                "Ollama Error:",
                aiResponse.status,
                errorText.slice(0, 1000)
            );

            return res.status(502).json({

                success: false,

                message: "Ollama could not process your request. Check that the selected model is installed."

            });

        }

        // Read Ollama response

        const data = await aiResponse.json();

        const answer = data.message?.content;

        if (
            typeof answer !== "string" ||
            !answer.trim()
        ) {

            return res.status(502).json({

                success: false,

                message: "Ollama returned an unexpected response format."

            });

        }

        // Return result to React

        res.json({

            success: true,

            answer: answer.trim(),

            profile: {
                subject: profile.subject,
                role: profile.role
            },

            promptMode: promptMode,

            aiProvider: "Ollama",

            model: OLLAMA_MODEL

        });

    } catch (error) {

        console.error("Backend Error:", error);

        if (error.name === "AbortError") {

            return res.status(504).json({

                success: false,

                message: "The AI request took too long. Please try again."

            });

        }

        if (
            error.cause?.code === "ECONNREFUSED" ||
            error.cause?.code === "ECONNRESET"
        ) {

            return res.status(503).json({

                success: false,

                message: "Cannot connect to Ollama. Make sure Ollama is running on your computer."

            });

        }

        res.status(500).json({

            success: false,

            message: "Unable to process your request. Check your backend and Ollama configuration."

        });

    }

});


// ==============================
// START SERVER
// ==============================

app.listen(PORT, () => {

    console.log("----------------------------------");
    console.log("AI Student Assistant Backend");
    console.log("AI Provider: Ollama");
    console.log("AI Model:", OLLAMA_MODEL);
    console.log(`Ollama URL: ${OLLAMA_URL}`);
    console.log(`Server running at http://localhost:${PORT}`);
    console.log("----------------------------------");

});
