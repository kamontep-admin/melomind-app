import "./globals.css";
import { Prompt } from "next/font/google";

const prompt = Prompt({
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata = {
  title: "MeloMind (เมโลมายด์) | AI Chatbot ค้นหาเพลงจากเสียงฮึมและเนื้อร้อง",
  description: "ผู้ช่วยอัจฉริยะค้นหาเพลงที่คุณนึกไม่ออก เพียงแค่ฮึมทำนองหรือพิมพ์เนื้อเพลงบางท่อน",
};

export default function RootLayout({ children }) {
  return (
    <html lang="th">
      <body className={prompt.className}>{children}</body>
    </html>
  );
}
