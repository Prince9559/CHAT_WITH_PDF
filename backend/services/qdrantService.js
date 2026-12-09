
const { QdrantClient } = require("@qdrant/js-client-rest");

const COLLECTION_NAME =
    process.env.QDRANT_COLLECTION || "pdf-docs";

const qdrant = new QdrantClient({
    url: process.env.QDRANT_URL,
    apiKey: process.env.QDRANT_API_KEY,
    timeout: 30000,
    checkCompatibility: false,
});

async function createCollection() {
    try {
        const result = await qdrant.getCollections();

        const exists = result.collections.some(
            collection => collection.name === COLLECTION_NAME
        );

        if (!exists) {
            await qdrant.createCollection(COLLECTION_NAME, {
                vectors: {
                    size: 3072,
                    distance: "Cosine",
                },
            });

            console.log("QDRANT: Collection created");
        } else {
            console.log("QDRANT: Collection already exists");
        }
    } catch (error) {
        console.error("QDRANT CONNECTION ERROR:", error);
        throw error;
    }
}

async function insertPoints(points) {
    if (!points || points.length === 0) {
        throw new Error("No points to insert");
    }

    await qdrant.upsert(COLLECTION_NAME, {
        points,
        wait: true,
    });

    console.log("QDRANT: Insertion successful");
}

async function searchPoints(vector) {
    return await qdrant.search(COLLECTION_NAME, {
        vector,
        limit: 3,
    });
}

module.exports = {
    createCollection,
    insertPoints,
    searchPoints,
};
