import { GoogleGenAI } from "@google/genai";
import { UserSummary } from "../types";

export const analyzeSubjectProfile = async (
  user: UserSummary,
): Promise<string> => {
  if (!process.env.API_KEY) {
    return "ACCESS_DENIED: MISSING_API_KEY_CREDENTIALS. CANNOT_PROCESS_SUBJECT.";
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Prepare a concise summary for the prompt to avoid token limits
  const daysSummary = Object.values(user.days)
    .sort((a, b) => b.dateStr.localeCompare(a.dateStr)) // Newest first
    .slice(0, 10) // Last 10 active days
    .map((d) => {
      const start = d.firstActivity
        ? d.firstActivity.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })
        : "N/A";
      const end = d.lastActivity
        ? d.lastActivity.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })
        : "N/A";
      const gapCount = d.gaps.length;
      const avgGap =
        gapCount > 0
          ? (
              d.gaps.reduce((acc, g) => acc + g.durationMinutes, 0) / gapCount
            ).toFixed(0)
          : 0;

      return `- ${d.dateStr}: Working ${start} to ${end}. Active ~${(d.activeDurationMinutes / 60).toFixed(1)}h. ${gapCount} long breaks (avg ${avgGap}m). Cost: $${d.totalCost.toFixed(2)}.`;
    })
    .join("\n");

  const prompt = `
    SYSTEM: You are an automated surveillance AI analyzing developer logs. 
    TONE: Clinical, forensic, slightly dystopian, sci-fi military. 
    TASK: Analyze the following work pattern data for Subject ${user.email}.
    
    DATA:
    Total tracked cost: $${user.totalCost.toFixed(2)}
    Recent Activity Logs:
    ${daysSummary}

    OUTPUT:
    Provide a "Subject Profile Report" in markdown.
    1. **Efficiency Rating**: (High/Medium/Low based on active hours vs span)
    2. **Behavioral Pattern**: (e.g., "Night Owl", "Early Riser", "Sporadic Burst Worker", "Consistent Grinder")
    3. **Anomalies**: (Any irregular gaps or unusually long/short days)
    4. **Cost Efficiency**: (Are they generating high costs?)
    5. **Final Verdict**: One sentence summary of the subject's reliability.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });
    return response.text || "ERROR: NO_DATA_RETURNED_FROM_CORE.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "ERROR: CONNECTION_FAILURE. TARGET_SYSTEM_UNREACHABLE.";
  }
};
