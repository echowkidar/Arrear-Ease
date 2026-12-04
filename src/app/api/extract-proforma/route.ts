import { NextRequest, NextResponse } from "next/server";
import { cpcData } from "@/lib/cpc-data";
import { requireUser } from "@/lib/server-auth";
import { normalizeProformaExtraction } from "@/lib/proforma-normalize";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(req: NextRequest) {
  const auth = await requireUser(req);
  if (auth.error) return auth.error;

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: "File is too large (max 10 MB)." }, { status: 413 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64Image = buffer.toString("base64");
    const mimeType = file.type || "image/jpeg";

    const geminiApiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.GOOGLE_GENAI_API_KEY;
    const ollamaApiKey = process.env.OLLAMA_API_KEY;
    const ollamaUrl = process.env.OLLAMA_URL || (ollamaApiKey ? "https://ollama.com" : "http://127.0.0.1:11434");
    const configuredModel = process.env.OLLAMA_MODEL;
    let ollamaModel = configuredModel || (ollamaApiKey ? "gemma4:31b" : "llama3.2-vision");
    if (ollamaApiKey && ollamaModel === "gemma4") {
      ollamaModel = "gemma4:31b";
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (ollamaApiKey) {
      headers["Authorization"] = `Bearer ${ollamaApiKey}`;
    }

    const validPayLevels = cpcData['7th'].payLevels.map((l: any) => l.level).join(", ");

    const prompt = `
You are a data extraction assistant. I will provide an image of a "PROFORMA FOR FIXATION OF PAY".
Extract the following information and return it strictly as a JSON object matching this structure:

{
  "employeeName": "string",
  "employeeId": "string",
  "designation": "string",
  "department": "string",
  "appointedAs": "string - item 5 'Appointed / Promoted as' copied EXACTLY as printed, e.g. 'Professor (CAS)'. Empty string if not present.",
  "fromDate": "YYYY-MM-DD",
  "fromDateText": "the same date copied EXACTLY as printed, e.g. 01.07.2024",
  "payFixationRef": "string",
  "hasRefixationSection": false,
  "paid": {
    "cpc": "7th",
    "basicPay": 0,
    "payLevel": "string",
    "incrementMonth": "string"
  },
  "toBePaid": {
    "cpc": "7th",
    "basicPay": 0,
    "payLevel": "string",
    "refixedBasicPay": 0,
    "refixedBasicPayDate": "",
    "refixedBasicPayDateText": "",
    "incrementMonth": "string"
  },
  "fullTextSummary": "string - Complete narrative summary of all sections, clauses, fixation rules, and notes present in the document",
  "orderClauses": "string - Any specific legal clauses, option under FR rules, internal audit endorsement text, or special conditions mentioned in the order"
}

IMPORTANT DATE INSTRUCTION:
All dates in the image are in Indian format DAY first (DD.MM.YYYY or DD/MM/YYYY). For example, "09.04.2022" means 9th April 2022, NOT September 4th, and "01.07.2024" means 1st July 2024, NOT 7th January. Format them as YYYY-MM-DD, AND also copy each date character-for-character as printed into the matching "...Text" field (fromDateText, refixedBasicPayDateText).

Use the image to extract:
- Name of employee
- I.D. No.
- Designation (Old)
- Department
- Item 5 "Appointed / Promoted as": copy the value written there exactly as printed, e.g. "Professor (CAS)" or "Associate Professor (Promotion)". Do not shorten it.
- From Date: Find the "Internal Audit Office Endorsement" section at the bottom. Extract the date immediately following the first "on" (e.g. "Pay Fixed at 26000 on 17.01.2023"). Format as YYYY-MM-DD.
- Pay Fixation Reference: Combine the "D.No./PRC Dated" from the top right corner AND the details from Section 14 "O.M./Ref. No. & Date".
- Existing Level in the revised pay structure (extract the level number, e.g. "12" from "Level - 12" or "AL-12" if applicable). IMPORTANT: Must EXACTLY match one of these valid levels: [${validPayLevels}]. If it doesn't match, choose the closest valid level.
- PAY LEVEL MAPPING (applies to both payLevel fields). The level is often printed with its pay range, e.g. "AL - 14 (₹ 144200-218200)": ignore spaces and the range, and map as follows:
  * "AL - 14", "AL-14", "Level 14", "Level - 14" (Professor, range 144200-218200) => "14/AL-14"
  * "AL - 15", "AL-15", "Academic Level 15", "Level 15", HAG scale, or the promotion is to Senior Professor (range 182200-224100) => "AL-15"
  * "15VC" is ONLY for a Vice Chancellor on fixed pay of 210000. NEVER use "15VC" for a Professor or Senior Professor.
- Pay in the revised pay structure as on the effective date (this is paid.basicPay)
- Date of Next Increment in the existing level (Section 8) (extract month number for paid.incrementMonth, e.g. "7" if July, "1" if Jan)
- Level in which appointed/promoted (this is toBePaid.payLevel, e.g. "13" from "Level - 13"). IMPORTANT: Must EXACTLY match one of these valid levels: [${validPayLevels}]. If it doesn't match, choose the closest valid level.
- Pay in the upgraded Level (Section 12) (this is toBePaid.basicPay, e.g. 26000)
- Date of Next Increment in upgraded level (Section 13) (extract month number for toBePaid.incrementMonth, e.g. "7" if July, "1" if Jan). If it says "N/A", "NA", "Nil" or the pay is fixed at the maximum ("Max."), return "" (no further increment).
- hasRefixationSection: true ONLY if the document has a separate item numbered "12(a)" (or "12 (a)") that gives a RE-FIXED pay with its own date. Otherwise false. Most proformas do NOT have it.
- Re-fixed amount (Section 12(a)) (this is toBePaid.refixedBasicPay, e.g. 27600). If there is no Section 12(a), return 0. NEVER copy the existing pay, the pay in the upgraded level, or any other number into this field.
- Date of re-fixation (Section 12(a)) (this is toBePaid.refixedBasicPayDate as YYYY-MM-DD and refixedBasicPayDateText exactly as printed). A re-fixation date is always 1st January or 1st July (usually "01.07.YYYY" = 1st July). If there is no Section 12(a), return "" for both.
- Full Text Summary of the entire proforma: Include all sections (1 to 15), table headers, and remarks.
- Order Clauses: Include exact text from Internal Audit Endorsement, option availed under FR 22(1)(a)(1), notional increment notes, and administrative conditions.

Return ONLY the raw JSON object, without any markdown formatting, backticks, or extra text.
`;

    let rawJsonResponseText = "";

    if (geminiApiKey) {
      const geminiModel = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${geminiApiKey}`;

      const response = await fetch(geminiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType: mimeType,
                    data: base64Image,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
          },
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error("Gemini API Error:", errText);
        return NextResponse.json(
          { error: `Google Gemini API error (${response.status}): ${response.statusText}${errText ? ` - ${errText}` : ""}` },
          { status: response.status }
        );
      }

      const data = await response.json();
      rawJsonResponseText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    } else {
      const response = await fetch(`${ollamaUrl}/api/generate`, {
        method: "POST",
        headers: headers,
        body: JSON.stringify({
          model: ollamaModel,
          prompt: prompt,
          images: [base64Image],
          format: "json",
          stream: false,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error("Ollama API Error:", errText);
        if (response.status === 402) {
          return NextResponse.json(
            { error: "AI service quota exhausted (402 Payment Required). Please recharge credits on your Ollama account." },
            { status: 402 }
          );
        }
        return NextResponse.json(
          { error: `AI service error (${response.status}): ${response.statusText}${errText ? ` - ${errText}` : ""}` },
          { status: response.status }
        );
      }

      const data = await response.json();
      rawJsonResponseText = data.response;
    }

    let jsonResponse;
    try {
      jsonResponse = JSON.parse(rawJsonResponseText);
    } catch (e) {
      console.error("Failed to parse JSON from AI response:", rawJsonResponseText);
      return NextResponse.json({ error: "Failed to parse AI response as JSON" }, { status: 500 });
    }

    // Fix day/month swaps and drop a re-fixed pay that is not really in the document
    const { data: cleaned, notes } = normalizeProformaExtraction(jsonResponse);
    if (notes.corrections.length) console.info("Proforma extraction corrections:", notes.corrections.join("; "));
    return NextResponse.json(cleaned);
  } catch (error: any) {
    console.error("Error processing proforma:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}
