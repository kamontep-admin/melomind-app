import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

// 1. ค้นหาเนื้อเพลงจริงจากฐานข้อมูล LRCLIB
async function searchLRCLIB(query) {
  try {
    const res = await fetch(
      `https://lrclib.net/api/search?q=${encodeURIComponent(query)}`,
      { headers: { "User-Agent": "MeloMind-App/1.0" } }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return data.slice(0, 5).map((item) => ({
      source: "LRCLIB",
      title: item.trackName,
      artist: item.artistName,
      album: item.albumName,
      lyricsSnippet: item.plainLyrics
        ? item.plainLyrics.slice(0, 600).replace(/\n/g, " / ")
        : "",
    }));
  } catch {
    return [];
  }
}

// 2. ค้นหาข้อมูลเพลงจริงจากฐานข้อมูล Apple iTunes (ครอบคลุมเพลงไทยสากลครบ)
async function searchITunes(query) {
  try {
    const res = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&country=TH&entity=song&limit=5`
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (data.results || []).map((item) => ({
      source: "iTunes",
      title: item.trackName,
      artist: item.artistName,
      year: item.releaseDate ? item.releaseDate.slice(0, 4) : "-",
      genre: item.primaryGenreName,
    }));
  } catch {
    return [];
  }
}

export async function POST(req) {
  try {
    const { query, mode } = await req.json();

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: "ยังไม่ได้ตั้งค่า GEMINI_API_KEY ในระบบ" },
        { status: 500 }
      );
    }

    // ค้นหาจากฐานข้อมูลเพลงจริง 2 แหล่งพร้อมกัน
    const [lrcMatches, itunesMatches] = await Promise.all([
      searchLRCLIB(query),
      searchITunes(query),
    ]);

    const combinedMatches = [...lrcMatches, ...itunesMatches];
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const systemPrompt = `คุณคือ "น้องเมโล" (MeloMind) AI ผู้เชี่ยวชาญด้านการค้นหาเพลงไทยและสากล
หน้าที่ของคุณคือระบุชื่อเพลงและศิลปินที่ตรงกับข้อความของผู้ใช้มากที่สุด

ข้อมูลอ้างอิงที่ค้นพบจากฐานข้อมูลเพลงจริง (LRCLIB และ iTunes):
${
  combinedMatches.length > 0
    ? JSON.stringify(combinedMatches, null, 2)
    : "ไม่พบในฐานข้อมูลโดยตรง ให้วิเคราะห์จากคลังความรู้ทางดนตรีของคุณอย่างแม่นยำ"
}

กฎเหล็กในการตอบ (ห้ามละเมิด):
1. ตรวจสอบท่อนเนื้อเพลงจริงทั้งหมดก่อนตอบเสมอ อย่าเดาจากแค่คำสั้นๆ คำเดียว (เช่น ท่อน "คำว่ารักเธอออกจากปากของฉันไป" คือเพลง "ฤดูที่ฉันเหงา" ของศิลปิน "Flure" ไม่ใช่เพลงดึงดัน)
2. หากมีเพลงที่ตรงใน "ข้อมูลอ้างอิงจากฐานข้อมูลเพลงจริง" ให้เลือกเพลงนั้นเป็นอันดับ 1 ทันที และใช้ชื่อเพลง/ชื่อศิลปินตามจริง
3. ตอบกลับเป็น JSON ตามโครงสร้างนี้เท่านั้น (ห้ามมีข้อความอื่นปน):
{
  "reply": "ข้อความตอบกลับสไตล์น้องเมโลที่สดใส เป็นกันเอง และกระชับ",
  "confidence": "99%",
  "song": {
    "title": "ชื่อเพลงที่ถูกต้อง",
    "artist": "ชื่อศิลปินที่ถูกต้อง",
    "year": "ปีที่ปล่อย",
    "genre": "แนวเพลง",
    "matchedLyric": "ท่อนเนื้อเพลงจริงที่ตรงกับที่ผู้ใช้พิมพ์",
    "reason": "เหตุผลสั้นๆ ที่มั่นใจว่าเป็นเพลงนี้"
  },
  "alternatives": [
    { "title": "ชื่อเพลงสำรอง 1", "artist": "ศิลปิน 1" },
    { "title": "ชื่อเพลงสำรอง 2", "artist": "ศิลปิน 2" },
    { "title": "ชื่อเพลงสำรอง 3", "artist": "ศิลปิน 3" }
  ]
}`;

    const prompt = `${systemPrompt}\n\nโหมดการค้นหา: ${mode || "text"}\nสิ่งที่ผู้ใช้ป้อน: "${query}"`;

    // ใช้ gemini-3.5-flash-lite และลองส่งซ้ำสูงสุด 3 ครั้งหากเซิร์ฟเวอร์หนาแน่น (503)
    const modelName = "gemini-3.5-flash-lite";
    const maxRetries = 3;
    let response = null;
    let lastError = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            temperature: 0.1,
          },
        });
        if (response && response.text) break;
      } catch (err) {
        lastError = err;
        const msg = String(err.message);
        // หากเซิร์ฟเวอร์หนาแน่น (503) ให้รอแล้วลองใหม่อัตโนมัติ
        if (
          (msg.includes("503") || msg.includes("UNAVAILABLE")) &&
          attempt < maxRetries
        ) {
          await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
          continue;
        }
        throw err;
      }
    }

    if (!response || !response.text) {
      throw lastError || new Error("เซิร์ฟเวอร์ AI กำลังหนาแน่น กรุณากดส่งใหม่อีกครั้ง");
    }

    const parsedData = JSON.parse(response.text);
    return NextResponse.json(parsedData);
  } catch (error) {
    console.error("Search Music API Error:", error);
    return NextResponse.json(
      { error: `เกิดข้อผิดพลาด: ${error.message || "ไม่สามารถเชื่อมต่อ AI ได้"}` },
      { status: 500 }
    );
  }
}
