# 🎵 MeloMind (เมโลมายด์) - AI Music Finder Web Application

เว็บแอปพลิเคชัน AI Chatbot ค้นหาเพลงจากการพิมพ์เนื้อเพลงบางท่อน คำอ่านผิดเพี้ยน อารมณ์เพลง และการฮึมทำนองผ่านไมโครโฟน พัฒนาด้วย **Next.js + Tailwind CSS + Gemini AI**

## 🚀 วิธีติดตั้งและรันบนเครื่อง (Local Development)

1. ติดตั้งไลบรารีทั้งหมด:
   ```bash
   npm install
   ```

2. สร้างไฟล์ `.env.local` โดยคัดลอกมาจาก `.env.example` แล้วใส่ API Key:
   ```env
   GEMINI_API_KEY=ใส่_API_Key_จาก_Google_AI_Studio
   AUDD_API_TOKEN=ใส่_Token_จาก_AudD.io_(ถ้ามี)
   ```

3. เริ่มรันเว็บไซต์:
   ```bash
   npm run dev
   ```
   จากนั้นเปิดเบราว์เซอร์ไปที่ `http://localhost:3000`

## 🌐 วิธีนำเว็บขึ้นออนไลน์จริง (Deploy ฟรีบน Vercel)

1. อัปโหลดโฟลเดอร์โปรเจกต์นี้ขึ้น **GitHub**
2. เข้าสู่ระบบที่ [vercel.com](https://vercel.com) และกด **Add New Project**
3. เลือก Repository ของโปรเจกต์นี้
4. ในหัวข้อ **Environment Variables** ให้เพิ่มตัวแปร `GEMINI_API_KEY` (และ `AUDD_API_TOKEN` หากมี)
5. กด **Deploy** รอประมาณ 1 นาที จะได้ลิงก์เว็บไซต์จริงพร้อมใช้งานทันที!
