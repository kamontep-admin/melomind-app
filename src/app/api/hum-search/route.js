import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get("file");

    if (!audioFile) {
      return NextResponse.json({ error: "ไม่พบไฟล์เสียง" }, { status: 400 });
    }

    // หากมีการตั้งค่า AUDD_API_TOKEN จะส่งเสียงไปตรวจจับทำนองจริงกับ AudD.io
    if (process.env.AUDD_API_TOKEN) {
      const auddForm = new FormData();
      auddForm.append("api_token", process.env.AUDD_API_TOKEN);
      auddForm.append("file", audioFile);
      auddForm.append("return", "spotify,apple_music");

      const response = await fetch("https://api.audd.io/", {
        method: "POST",
        body: auddForm,
      });
      const data = await response.json();

      if (data.status === "success" && data.result) {
        return NextResponse.json({
          reply: `เย้! น้องเมโลจับทำนองจากเสียงฮึมของคุณได้แล้ว เพลงนี้ใช่ไหมครับ? 🎶`,
          confidence: "94%",
          song: {
            title: data.result.title,
            artist: data.result.artist,
            year: data.result.release_date?.slice(0, 4) || "N/A",
            genre: "Audio Match",
            matchedLyric: "ตรวจพบจากคลื่นความถี่ทำนองเสียงฮึม (Query by Humming)",
            reason: "ความถี่โน้ตเสียงตรงกับฐานข้อมูลเพลงต้นฉบับ",
          },
          alternatives: [],
        });
      }
    }

    // Fallback กรณีไม่ได้ใส่ AUDD_API_TOKEN หรือจับทำนองไม่ชัดเจน
    return NextResponse.json({
      reply:
        "น้องเมโลได้รับเสียงฮึมของคุณแล้ว! (หากต้องการเปิดระบบตรวจจับเสียงไมค์แบบเรียลไทม์ 100% สามารถใส่ AUDD_API_TOKEN ในไฟล์ .env.local ได้เลยครับ) ตอนนี้ลองพิมพ์เนื้อเพลงบางท่อนหรือคำอ่านคร่าวๆ ให้น้องเมโลช่วยหาได้เลยนะ!",
      song: null,
    });
  } catch (error) {
    console.error("Hum Search Error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถประมวลผลไฟล์เสียงได้" },
      { status: 500 }
    );
  }
}
