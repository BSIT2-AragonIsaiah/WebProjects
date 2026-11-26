
import { useState } from "react";

// ==============================
// ASSIGNMENT PROFILES
// ==============================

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

// ==============================
// GENERATE PROFILE
// ==============================

function getProfile(studentId) {

    const total = studentId
        .toUpperCase()
        .split("")
        .reduce((sum, character) => {
            return sum + character.charCodeAt(0);
        }, 0);

    return profiles[total % profiles.length];

}

// ==============================
// GENERATE PROMPT PREVIEW
// ==============================

function buildPromptPreview(
    studentId,
    profile,
    question,
    promptMode
) {

    if (!profile) {
        return "";
    }

    if (promptMode === "basic") {

        return `
You are a helpful AI assistant.

Student ID: ${studentId}

Subject: ${profile.subject}

Question:
${question || "[Your question will appear here.]"}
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
${question || "[Your question will appear here.]"}

RESPONSE FORMAT:
${profile.format}

INSTRUCTIONS:
1. Use simple and understandable language.
2. Explain the concept clearly.
3. Provide a practical example whenever appropriate.
4. Follow the required response format.
5. Do not invent facts, statistics, or references.
6. Clearly state any uncertainty.
7. Encourage the student to understand the answer.
`;

}

// ==============================
// MAIN COMPONENT
// ==============================

function App() {

    // Student information

    const [studentId, setStudentId] = useState("");

    const [profile, setProfile] = useState(null);

    // Question and AI response

    const [question, setQuestion] = useState("");

    const [answer, setAnswer] = useState("");

    // Prompt settings

    const [promptMode, setPromptMode] = useState("improved");

    // Loading and error

    const [loading, setLoading] = useState(false);

    const [error, setError] = useState("");

    // Reflection

    const [reflection, setReflection] = useState("");

    // Store both responses for comparison

    const [comparison, setComparison] = useState({
        basic: "",
        improved: ""
    });

    // ==============================
    // GENERATE ASSIGNMENT
    // ==============================

    function generateAssignment() {

        const cleanId = studentId.trim();

        if (!cleanId) {

            setError("Please enter your student ID.");

            setProfile(null);

            return;

        }

        if (cleanId.length > 50) {

            setError("Student ID must not exceed 50 characters.");

            return;

        }

        const assignedProfile = getProfile(cleanId);

        setStudentId(cleanId);

        setProfile(assignedProfile);

        setError("");

        setAnswer("");

        setReflection("");

        setComparison({
            basic: "",
            improved: ""
        });

    }

    // ==============================
    // ASK AI
    // ==============================

    async function askAI() {

        if (!profile) {

            setError("Please generate your assignment profile first.");

            return;

        }

        if (!question.trim()) {

            setError("Please enter a question.");

            return;

        }

        setLoading(true);

        setError("");

        setAnswer("");

        try {

            const response = await fetch(
                "http://localhost:5000/api/ask",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({

                        studentId: studentId,

                        question: question,

                        promptMode: promptMode

                    })

                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {

                throw new Error(
                    data.message || "Unable to process your request."
                );

            }

            // Display actual AI response

            setAnswer(data.answer);

            // Save response for prompt comparison

            setComparison(previous => ({
                ...previous,
                [promptMode]: data.answer
            }));

        } catch (err) {

            setError(
                err.message ||
                "Unable to connect to the backend."
            );

        } finally {

            setLoading(false);

        }

    }

    // ==============================
    // PROMPT PREVIEW
    // ==============================

    const promptPreview = buildPromptPreview(
        studentId,
        profile,
        question,
        promptMode
    );

    // ==============================
    // USER INTERFACE
    // ==============================

    return (

        <div className="app-container">

            <header className="header">

                <div className="header-content">

                    <div className="logo">
                        AI
                    </div>

                    <div>
                        <h1>AI Student Assistant</h1>

                        <p>
                            Your personal academic learning assistant
                        </p>
                    </div>

                </div>

            </header>

            <main className="container">

                {/* STUDENT INFORMATION */}

                <section className="panel">

                    <h2>Student Information</h2>

                    <p className="description">
                        Enter your student identifier to generate
                        your personalized assignment.
                    </p>

                    <label htmlFor="studentId">
                        Student ID
                    </label>

                    <input
                        id="studentId"
                        type="text"
                        placeholder="Enter your student ID"
                        value={studentId}
                        onChange={(e) => {
                            setStudentId(e.target.value);
                            setProfile(null);
                            setAnswer("");
                            setError("");
                        }}
                        maxLength={50}
                    />

                    <button
                        className="primary-button"
                        onClick={generateAssignment}
                        disabled={loading}
                    >
                        Generate My Assignment
                    </button>

                </section>

                {/* ASSIGNMENT PROFILE */}

                {profile && (

                    <section className="panel profile-panel">

                        <h2>Your Assignment Profile</h2>

                        <div className="profile-details">

                            <span className="profile-label">
                                Student ID
                            </span>

                            <strong>{studentId}</strong>

                            <span className="profile-label">
                                Assigned Subject
                            </span>

                            <strong>{profile.subject}</strong>

                            <span className="profile-label">
                                AI Assistant Role
                            </span>

                            <strong>{profile.role}</strong>

                            <span className="profile-label">
                                Required Task
                            </span>

                            <p>{profile.requirement}</p>

                            <span className="profile-label">
                                Expected Response Format
                            </span>

                            <p>{profile.format}</p>

                        </div>

                    </section>

                )}

                {/* AI QUESTION */}

                <section className="panel">

                    <h2>Ask the AI Assistant</h2>

                    <p className="description">
                        Enter a question related to your assigned
                        academic subject.
                    </p>

                    <label htmlFor="question">
                        Your Question
                    </label>

                    <textarea
                        id="question"
                        rows="5"
                        maxLength={2000}
                        placeholder="Enter your academic question here..."
                        value={question}
                        onChange={(e) => setQuestion(e.target.value)}
                    />

                    <div className="character-count">
                        {question.length}/2000 characters
                    </div>

                    <label htmlFor="promptMode">
                        Prompt Type
                    </label>

                    <select
                        id="promptMode"
                        value={promptMode}
                        onChange={(e) => {
                            setPromptMode(e.target.value);
                            setAnswer("");
                            setError("");
                        }}
                    >

                        <option value="basic">
                            Basic Prompt
                        </option>

                        <option value="improved">
                            Improved Prompt
                        </option>

                    </select>

                    <div className="prompt-info">

                        {promptMode === "basic"
                            ? "Basic prompt: Uses a simple instruction related to your question."
                            : "Improved prompt: Includes your assigned role, subject, task, response format, and instructions."
                        }

                    </div>

                    <button
                        className="primary-button"
                        onClick={askAI}
                        disabled={loading}
                    >

                        {loading
                            ? "Generating Response..."
                            : "Ask AI"
                        }

                    </button>

                    {loading && (

                        <div className="loading">

                            <div className="spinner"></div>

                            <p>
                                The AI assistant is processing your question...
                            </p>

                        </div>

                    )}

                    {error && (

                        <div className="error-message">

                            {error}

                        </div>

                    )}

                </section>

                {/* PROMPT PREVIEW */}

                {profile && (

                    <section className="panel">

                        <h2>Personalized Prompt Preview</h2>

                        <p className="description">
                            This is the prompt structure sent to the AI API.
                        </p>

                        <pre className="prompt-preview">
                            {promptPreview}
                        </pre>

                    </section>

                )}

                {/* AI RESPONSE */}

                {answer && (

                    <section className="panel answer-panel">

                        <h2>AI Generated Response</h2>

                        <div className="answer-content">
                            {answer}
                        </div>

                        <p className="disclaimer">
                            Note: AI-generated information may contain
                            inaccuracies. Verify important information
                            using reliable academic sources.
                        </p>

                    </section>

                )}

                {/* PROMPT COMPARISON */}

                {profile && (

                    <section className="panel">

                        <h2>Prompt Improvement Comparison</h2>

                        <p className="description">
                            Submit the same question using both prompt
                            types to compare their responses.
                        </p>

                        <div className="comparison-grid">

                            <div className="comparison-card">

                                <h3>Basic Prompt</h3>

                                {comparison.basic ? (

                                    <p>{comparison.basic}</p>

                                ) : (

                                    <p className="empty-state">
                                        No basic prompt response yet.
                                    </p>

                                )}

                            </div>

                            <div className="comparison-card">

                                <h3>Improved Prompt</h3>

                                {comparison.improved ? (

                                    <p>{comparison.improved}</p>

                                ) : (

                                    <p className="empty-state">
                                        No improved prompt response yet.
                                    </p>

                                )}

                            </div>

                        </div>

                    </section>

                )}

                {/* STUDENT REFLECTION */}

                <section className="panel">

                    <h2>Student Reflection</h2>

                    <p className="description">
                        Reflect on what you learned from the AI response.
                    </p>

                    <label htmlFor="reflection">
                        What did you learn from the AI response?
                        What information should be verified?
                    </label>

                    <textarea
                        id="reflection"
                        rows="5"
                        placeholder="Write your reflection here..."
                        value={reflection}
                        onChange={(e) => setReflection(e.target.value)}
                    />

                    <p className="reflection-note">
                        Your reflection is available during this session.
                        Copy it before refreshing or closing the page.
                    </p>

                </section>

            </main>

            <footer>

                <p>
                    AI Student Assistant | Session 17 - AI API Integration
                </p>

                <p>
                    React + Node.js + Express
                </p>

            </footer>

        </div>

    );

}

export default App;
