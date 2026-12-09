
const { GoogleGenAI } = require("@google/genai");

if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing in environment variables");
}

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});

const EMBEDDING_MODEL = "gemini-embedding-001";

async function createEmbedding(text) {
    try {
        if (!text || typeof text !== "string" || !text.trim()) {
            throw new Error("Embedding text cannot be empty");
        }

        console.log("GEMINI: Embedding request started");
        console.log("GEMINI: Text length:", text.length);

        const response = await ai.models.embedContent({
            model: EMBEDDING_MODEL,
            contents: text,
        });

        const embedding = response?.embeddings?.[0]?.values;

        if (!Array.isArray(embedding) || embedding.length === 0) {
            throw new Error("Gemini returned an empty embedding");
        }

        if (embedding.length !== 3072) {
            throw new Error(
                `Invalid embedding dimensions. Expected 3072, received ${embedding.length}`
            );
        }

        if (!embedding.every(Number.isFinite)) {
            throw new Error("Gemini returned invalid embedding values");
        }

        console.log(
            "GEMINI: Embedding generated successfully",
            embedding.length
        );

        return embedding;

    } catch (error) {
        console.error("========== GEMINI ERROR ==========");
        console.error("MESSAGE:", error.message);
        console.error("CAUSE:", error.cause?.message);
        console.error("CODE:", error.cause?.code);
        console.error("STATUS:", error.status);
        console.error("STACK:", error.stack);
        console.error("==================================");

        const newError = new Error(
            `Gemini embedding failed: ${error.message}`
        );

        newError.cause = error;
        throw newError;
    }
}

module.exports = {
    createEmbedding,
};
