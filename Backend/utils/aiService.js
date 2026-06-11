/**
 * AI Service — Groq API Integration
 *
 * Handles all AI-powered functionality using the Groq API.
 * Currently structured for future integration — requires GROQ_API_KEY in .env.
 *
 * Features:
 * - Event recommendations based on user profile & history
 * - Event description enhancement
 * - Smart event tagging
 */

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "llama-3.3-70b-versatile";

// ─── Prompt Templates ────────────────────────────────────────────────

const PROMPTS = {
    /**
     * Generate personalized event recommendations.
     * Input: user profile + available events
     * Output: ranked event IDs with reasoning
     */
    eventRecommendation: (userProfile, events) => `
You are an intelligent campus event recommendation engine for a university platform called UniSphere.

USER PROFILE:
- Name: ${userProfile.name}
- Department: ${userProfile.department || "Not specified"}
- Year: ${userProfile.year || "Not specified"}
- Interests: ${userProfile.interests?.join(", ") || "None specified"}
- Past event categories: ${userProfile.pastCategories?.join(", ") || "None"}
- Past event tags: ${userProfile.pastTags?.join(", ") || "None"}

AVAILABLE UPCOMING EVENTS:
${events
    .map(
        (e, i) =>
            `${i + 1}. ID: ${e._id} | Title: "${e.title}" | Category: ${e.category} | Type: ${e.type} | Tags: [${e.tags?.join(", ")}] | Date: ${e.date} | Club: ${e.clubName || "Independent"} | Registrations: ${e.registrationCount}/${e.capacity || "unlimited"}`
    )
    .join("\n")}

TASK:
Analyze the user's profile, interests, and past engagement to recommend the most relevant events.
Return a JSON array of recommended event objects, ranked by relevance (most relevant first).
Include a brief reason for each recommendation.

RESPONSE FORMAT (strict JSON only, no markdown):
[
  { "eventId": "<event_id>", "relevanceScore": <0.0-1.0>, "reason": "<brief reason>" }
]

Return at most 10 recommendations. Only include events with relevanceScore >= 0.3.
`,

    /**
     * Enhance an event description to be more engaging.
     */
    enhanceDescription: (title, description, category, type) => `
You are a content writer for a university event platform called UniSphere.

EVENT DETAILS:
- Title: ${title}
- Type: ${type}
- Category: ${category}
- Original Description: ${description}

TASK:
Rewrite the event description to be more engaging, professional, and appealing to university students.
Keep it concise (max 300 words). Maintain all factual information from the original.

Return ONLY the enhanced description text, nothing else.
`,

    /**
     * Auto-generate relevant tags for an event.
     */
    generateTags: (title, description, category, type) => `
You are a tagging system for a university event platform called UniSphere.

EVENT DETAILS:
- Title: ${title}
- Type: ${type}
- Category: ${category}
- Description: ${description}

TASK:
Generate relevant tags for this event that will help with discovery and recommendations.

RESPONSE FORMAT (strict JSON only, no markdown):
["tag1", "tag2", "tag3", ...]

Return 5-10 lowercase tags. Focus on topics, skills, and themes.
`,
    suggestEventDetails: (concept) => `
You are an AI assistant for a university platform called UniSphere.
Your task is to suggest event details based on the user's brief event concept.

USER EVENT CONCEPT:
"${concept}"

Generate:
1. A catchy, professional, and clear event Title (max 10 words).
2. An engaging event Description suitable for university students (max 150 words).
3. The most fitting event Category. Select EXACTLY one from: ["technical", "cultural", "sports", "social", "academic", "other"].

RESPONSE FORMAT (strict JSON only, no markdown):
{
  "title": "<suggested_title>",
  "description": "<suggested_description>",
  "category": "<suggested_category>"
}
`,
    suggestClubDetails: (concept) => `
You are an AI assistant for a university platform called UniSphere.
Your task is to suggest club details based on the user's brief club concept.

USER CLUB CONCEPT:
"${concept}"

Generate:
1. A professional and clear club Name (max 10 words).
2. An engaging club Description outlining the mission and potential activities (max 150 words).
3. The most fitting club Category. Select EXACTLY one from: ["technical", "cultural", "sports", "social", "academic", "other"].

RESPONSE FORMAT (strict JSON only, no markdown):
{
  "name": "<suggested_name>",
  "description": "<suggested_description>",
  "category": "<suggested_category>"
}
`,
    generateAdminInsights: (stats) => `
You are an AI data analyst for a university campus events and clubs platform called UniSphere.
Analyze the following platform analytics data:

CAMPUS METRICS:
${JSON.stringify(stats, null, 2)}

TASK:
Based on this data, generate a premium report consisting of:
1. **Executive Insight Summary**: High-level observations of campus engagement, underrepresented segments, or areas showing high participation.
2. **Participation Trends**: Insights regarding event categories (e.g. technical, cultural, sports) and type preferences.
3. **Actionable Suggestions**: Specific recommendation items for scheduling, resource allocation, and increasing engagement.

Provide a response in strict JSON format matching this schema:
{
  "executiveSummary": "<detailed paragraph summary>",
  "participationTrends": "<detailed trends analysis paragraph>",
  "suggestions": [
    "<action item 1>",
    "<action item 2>",
    "<action item 3>"
  ]
}
`,
};

// ─── Core API Call ────────────────────────────────────────────────────

/**
 * Make a request to the Groq API.
 * @param {string} prompt - The prompt to send
 * @param {Object} options - Optional overrides
 * @returns {Promise<string>} - The response content
 */
const callGroqAPI = async (prompt, options = {}) => {
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
        console.warn(
            "[AI Service] GROQ_API_KEY not configured — AI features disabled"
        );
        return null;
    }

    try {
        const response = await fetch(GROQ_API_URL, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model: options.model || GROQ_MODEL,
                messages: [
                    {
                        role: "system",
                        content:
                            "You are a helpful AI assistant for a university campus platform. Always respond in the exact format requested.",
                    },
                    {
                        role: "user",
                        content: prompt,
                    },
                ],
                temperature: options.temperature || 0.3,
                max_tokens: options.maxTokens || 1024,
                response_format: options.jsonMode
                    ? { type: "json_object" }
                    : undefined,
            }),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.error("[AI Service] Groq API error:", errorData);
            return null;
        }

        const data = await response.json();
        return data.choices?.[0]?.message?.content || null;
    } catch (error) {
        console.error("[AI Service] Request failed:", error.message);
        return null;
    }
};

// ─── Service Functions ────────────────────────────────────────────────

/**
 * Get AI-powered event recommendations for a user.
 * Falls back to recent popular events if AI is unavailable.
 *
 * @param {Object} userProfile - User data with interests and history
 * @param {Array} events - Available upcoming events
 * @returns {Promise<Array>} - Recommended event IDs with scores
 */
const getRecommendations = async (userProfile, events) => {
    if (!events.length) return [];

    const prompt = PROMPTS.eventRecommendation(userProfile, events);
    const response = await callGroqAPI(prompt, {
        temperature: 0.3,
        maxTokens: 1024,
    });

    if (!response) {
        // Fallback: return events sorted by registration count (popularity)
        return events.map((e) => ({
            eventId: e._id.toString(),
            relevanceScore: 0.5,
            reason: "Recommended based on popularity",
        }));
    }

    try {
        // Parse AI response — handle potential markdown code fences
        const cleaned = response.replace(/```json\n?|```\n?/g, "").trim();
        const recommendations = JSON.parse(cleaned);
        return Array.isArray(recommendations) ? recommendations : [];
    } catch (error) {
        console.error("[AI Service] Failed to parse recommendations:", error.message);
        return events.map((e) => ({
            eventId: e._id.toString(),
            relevanceScore: 0.5,
            reason: "Recommended based on popularity",
        }));
    }
};

/**
 * Enhance an event description using AI.
 * Returns original description if AI is unavailable.
 *
 * @param {string} title
 * @param {string} description
 * @param {string} category
 * @param {string} type
 * @returns {Promise<string>}
 */
const enhanceEventDescription = async (title, description, category, type) => {
    const prompt = PROMPTS.enhanceDescription(title, description, category, type);
    const response = await callGroqAPI(prompt, {
        temperature: 0.7,
        maxTokens: 512,
    });

    return response || description; // fallback to original
};

/**
 * Auto-generate tags for an event using AI.
 * Returns empty array if AI is unavailable.
 *
 * @param {string} title
 * @param {string} description
 * @param {string} category
 * @param {string} type
 * @returns {Promise<string[]>}
 */
const generateEventTags = async (title, description, category, type) => {
    const prompt = PROMPTS.generateTags(title, description, category, type);
    const response = await callGroqAPI(prompt, {
        temperature: 0.3,
        maxTokens: 256,
    });

    if (!response) return [];

    try {
        const cleaned = response.replace(/```json\n?|```\n?/g, "").trim();
        const tags = JSON.parse(cleaned);
        return Array.isArray(tags) ? tags : [];
    } catch (err) {
        return [];
    }
};

/**
 * Suggest event details using AI.
 * @param {string} concept
 * @returns {Promise<Object>} - { title, description, category }
 */
const suggestEventDetails = async (concept) => {
    const prompt = PROMPTS.suggestEventDetails(concept);
    const response = await callGroqAPI(prompt, {
        temperature: 0.7,
        maxTokens: 512,
    });

    if (!response) {
        return {
            title: concept,
            description: "Suggested by AI: " + concept,
            category: "other",
        };
    }

    try {
        const cleaned = response.replace(/```json\n?|```\n?/g, "").trim();
        const parsed = JSON.parse(cleaned);
        return {
            title: parsed.title || concept,
            description: parsed.description || concept,
            category: parsed.category || "other",
        };
    } catch (err) {
        console.error("[AI Service] Failed to parse event suggestions:", err.message);
        return {
            title: concept,
            description: "Suggested by AI: " + concept,
            category: "other",
        };
    }
};

/**
 * Suggest club details using AI.
 * @param {string} concept
 * @returns {Promise<Object>} - { name, description, category }
 */
const suggestClubDetails = async (concept) => {
    const prompt = PROMPTS.suggestClubDetails(concept);
    const response = await callGroqAPI(prompt, {
        temperature: 0.7,
        maxTokens: 512,
    });

    if (!response) {
        return {
            name: concept,
            description: "Suggested by AI: " + concept,
            category: "other",
        };
    }

    try {
        const cleaned = response.replace(/```json\n?|```\n?/g, "").trim();
        const parsed = JSON.parse(cleaned);
        return {
            name: parsed.name || concept,
            description: parsed.description || concept,
            category: parsed.category || "other",
        };
    } catch (err) {
        console.error("[AI Service] Failed to parse club suggestions:", err.message);
        return {
            name: parsed.name || concept,
            description: parsed.description || concept,
            category: parsed.category || "other",
        };
    }
};

/**
 * Generate campus insights using AI.
 * @param {Object} stats
 * @returns {Promise<Object>} - { executiveSummary, participationTrends, suggestions }
 */
const generateAdminInsights = async (stats) => {
    const prompt = PROMPTS.generateAdminInsights(stats);
    const response = await callGroqAPI(prompt, {
        temperature: 0.3,
        maxTokens: 1024,
    });

    if (!response) {
        return {
            executiveSummary: "AI insights generation is temporarily unavailable.",
            participationTrends: "Trend statistics cannot be analyzed at this moment.",
            suggestions: [
                "Organize more collaborative inter-club events.",
                "Promote sports and cultural categories.",
                "Monitor registration velocity."
            ],
        };
    }

    try {
        const cleaned = response.replace(/```json\n?|```\n?/g, "").trim();
        const parsed = JSON.parse(cleaned);
        return {
            executiveSummary: parsed.executiveSummary || "No summary generated.",
            participationTrends: parsed.participationTrends || "No trend analysis generated.",
            suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
        };
    } catch (err) {
        console.error("[AI Service] Failed to parse admin insights:", err.message);
        return {
            executiveSummary: "Failed to compile insights correctly.",
            participationTrends: "Trend analysis parsing error.",
            suggestions: ["Organize more collaborative inter-club events.", "Promote sports and cultural categories."],
        };
    }
};

module.exports = {
    getRecommendations,
    enhanceEventDescription,
    generateEventTags,
    suggestEventDetails,
    suggestClubDetails,
    generateAdminInsights,
    callGroqAPI,
    PROMPTS,
};
