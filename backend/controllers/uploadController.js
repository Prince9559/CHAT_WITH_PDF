
const fs = require("fs");
const pdfParse = require("pdf-parse");

const { createEmbedding } = require("../services/embeddingService");
const { insertPoints } = require("../services/qdrantService");
const chunkText = require("../utils/chunkText");

async function uploadPDF(req, res) {
    let filePath = null;

    try {
        console.log("========== PDF UPLOAD START ==========");

        // STEP 1: Check uploaded file
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please upload a PDF."
            });
        }

        filePath = req.file.path;

        console.log("STEP 1: File received");
        console.log("File name:", req.file.originalname);
        console.log("File size:", req.file.size);

        // STEP 2: Validate PDF
        const isPDF =
            req.file.mimetype === "application/pdf" ||
            req.file.originalname.toLowerCase().endsWith(".pdf");

        if (!isPDF) {
            return res.status(400).json({
                success: false,
                message: "Only PDF files are allowed."
            });
        }

        // STEP 3: Read PDF
        console.log("STEP 2: Reading PDF");

        const dataBuffer = fs.readFileSync(filePath);

        const pdfData = await pdfParse(dataBuffer);

        console.log("STEP 3: PDF parsed successfully");
        console.log("Total pages:", pdfData.numpages);

        // STEP 4: Extract text
        const extractedText = pdfData.text;

        if (!extractedText || !extractedText.trim()) {
            return res.status(400).json({
                success: false,
                message: "No readable text found in PDF."
            });
        }

        console.log("STEP 4: Text extracted");
        console.log("Text length:", extractedText.length);

        // STEP 5: Create chunks
        const chunks = chunkText(extractedText);

        if (!chunks || chunks.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Unable to create PDF text chunks."
            });
        }

        console.log("STEP 5: Chunks created:", chunks.length);

        // STEP 6: Generate embeddings
        const points = [];

        for (let i = 0; i < chunks.length; i++) {

            console.log(
                `STEP 6: Generating embedding ${i + 1}/${chunks.length}`
            );

            const embedding = await createEmbedding(chunks[i]);

            if (!Array.isArray(embedding) || embedding.length === 0) {
                throw new Error(
                    `Invalid embedding received for chunk ${i + 1}`
                );
            }

            if (!embedding.every(Number.isFinite)) {
                throw new Error(
                    `Embedding contains invalid values at chunk ${i + 1}`
                );
            }

            points.push({
                id: require("crypto").randomUUID(),
                vector: embedding,
                payload: {
                    text: chunks[i],
                    fileName: req.file.originalname,
                    chunkIndex: i
                }
            });

            console.log(
                `STEP 7: Embedding generated ${i + 1}/${chunks.length}`
            );
        }

        // STEP 8: Insert into Qdrant
        console.log("STEP 8: Inserting points into Qdrant");
        console.log("Total points:", points.length);

        await insertPoints(points);

        console.log("STEP 9: Qdrant insertion successful");

        // STEP 10: Success response
        return res.status(200).json({
            success: true,
            message: "PDF Uploaded Successfully",
            totalPages: pdfData.numpages,
            totalChunks: chunks.length
        });

    } catch (error) {

        console.error("========== PDF UPLOAD ERROR ==========");

        console.error("MESSAGE:", error.message);
        console.error("STACK:", error.stack);
        console.error("CAUSE:", error.cause);
        console.error("CAUSE MESSAGE:", error.cause?.message);
        console.error("CAUSE CODE:", error.cause?.code);
        console.error("STATUS:", error.status);

        console.error("======================================");

        return res.status(500).json({
            success: false,
            message: error.message || "PDF upload failed",
            cause: error.cause?.message || null,
            code: error.cause?.code || null
        });

    } finally {

        // STEP 11: Delete temporary uploaded PDF
        if (filePath && fs.existsSync(filePath)) {
            try {
                fs.unlinkSync(filePath);
                console.log("Temporary PDF deleted successfully");
            } catch (cleanupError) {
                console.error(
                    "Temporary PDF cleanup error:",
                    cleanupError.message
                );
            }
        }

        console.log("========== PDF UPLOAD END ==========");
    }
}

module.exports = {
    uploadPDF
};
