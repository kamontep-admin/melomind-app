"use client";

import React, { useState, useRef, useEffect } from "react";
import { Mic, Square, Send, Music, Sparkles, ExternalLink, Disc3, Volume2 } from "lucide-react";

export default function MeloMindPage() {
  const [messages, setMessages] = useState([
    {
      role: "ai",
      text: "สวัสดีครับ! ผม 'น้องเมโล' (MeloMind) 🎧 เพลงไหนติดอยู่ในหัวแต่จำชื่อไม่ได้ กดปุ่มไมค์เพื่อฮึมทำนอง หรือพิมพ์เนื้อเพลงที่จำได้คร่าวๆ มาได้เลยครับ!",
      song: null,
    },
  ]);
  const [input, setInput] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [audioBars, setAudioBars] = useState([25, 45, 70, 50, 30]);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const analyserRef = useRef(null);
  const animFrameRef = useRef(null);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSendText = async (customText = null) => {
    const textToSend = (customText || input).trim();
    if (!textToSend || isLoading) return;

    setMessages((prev) => [...prev, { role: "user", text: textToSend }]);
    if (!customText) setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/search-music", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: textToSend, mode: "text" }),
      });
      const data = await res.json();

      if (data.error) {
        setMessages((prev) => [
          ...prev,
          { role: "ai", text: `⚠️ ${data.error}`, song: null },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: "ai",
            text: data.reply,
            song: data.song,
            confidence: data.confidence,
            alternatives: data.alternatives,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "ai", text: "ขออภัยครับ ระบบขัดข้องชั่วคราว ลองใหม่อีกครั้งนะครับ", song: null },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      // Audio Visualizer Setup
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 32;
      source.connect(analyser);
      analyserRef.current = analyser;

      const updateVisualizer = () => {
        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(dataArray);
        const bars = [
          Math.max(20, (dataArray[1] / 255) * 100),
          Math.max(30, (dataArray[3] / 255) * 100),
          Math.max(25, (dataArray[5] / 255) * 100),
          Math.max(35, (dataArray[7] / 255) * 100),
          Math.max(20, (dataArray[9] / 255) * 100),
        ];
        setAudioBars(bars);
        animFrameRef.current = requestAnimationFrame(updateVisualizer);
      };
      updateVisualizer();

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        cancelAnimationFrame(animFrameRef.current);
        setAudioBars([25, 45, 70, 50, 30]);
        stream.getTracks().forEach((track) => track.stop());

        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        setMessages((prev) => [
          ...prev,
          { role: "user", text: "🎤 [ส่งไฟล์เสียงฮึมทำนองเพลง]" },
        ]);
        setIsLoading(true);

        const formData = new FormData();
        formData.append("file", audioBlob, "hum.webm");

        try {
          const res = await fetch("/api/hum-search", {
            method: "POST",
            body: formData,
          });
          const data = await res.json();
          setMessages((prev) => [
            ...prev,
            {
              role: "ai",
              text: data.reply || data.error,
              song: data.song || null,
              confidence: data.confidence,
              alternatives: data.alternatives,
            },
          ]);
        } catch {
          setMessages((prev) => [
            ...prev,
            { role: "ai", text: "ไม่สามารถส่งไฟล์เสียงได้ กรุณาลองใหม่ครับ", song: null },
          ]);
        } finally {
          setIsLoading(false);
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch {
      alert("กรุณาอนุญาตการใช้งานไมโครโฟนบนเบราว์เซอร์เพื่อฮึมเพลงครับ");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 flex flex-col">
      {/* Header / Navbar */}
      <header className="border-b border-slate-800/80 bg-[#0B0F19]/90 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Custom SVG Logo */}
            <svg width="40" height="40" viewBox="0 0 64 64" fill="none">
              <defs>
                <linearGradient id="meloGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#8B5CF6" />
                  <stop offset="50%" stopColor="#06B6D4" />
                  <stop offset="100%" stopColor="#F43F5E" />
                </linearGradient>
              </defs>
              <rect width="64" height="64" rx="16" fill="#131A2B" stroke="url(#meloGrad)" strokeWidth="2" />
              <path
                d="M12 42 L20 24 L28 44 L36 20 L44 38 L44 16 L54 20"
                stroke="url(#meloGrad)"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="40" cy="42" r="5" fill="#F43F5E" />
            </svg>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-violet-400 via-cyan-400 to-rose-400 bg-clip-text text-transparent">
                MeloMind
              </h1>
              <p className="text-xs text-slate-400">AI Music Finder • ฮึมปุ๊บ เจอปั๊บ</p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-xs bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-full text-cyan-400">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Powered by Gemini AI</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Sidebar: Interactive Mascot "Nong Melo" */}
        <aside className="lg:col-span-4 flex flex-col items-center justify-between bg-[#131A2B] border border-slate-800/90 rounded-3xl p-6 shadow-xl">
          <div className="text-center">
            <span className="inline-block text-xs font-medium px-3 py-1 rounded-full bg-violet-500/15 text-violet-300 border border-violet-500/30 mb-3">
              มาสคอตประจำตัว AI
            </span>
            <h2 className="text-lg font-semibold text-white">น้องเมโล (Nong Melo)</h2>
            <p className="text-xs text-slate-400 mt-1">
              {isRecording
                ? "กำลังตั้งใจฟังเสียงฮึมของคุณอยู่..."
                : isLoading
                ? "กำลังสแกนฐานข้อมูลนับล้านเพลง..."
                : "พร้อมช่วยหาเพลงที่ติดอยู่ในหัวคุณแล้ว!"}
            </p>
          </div>

          {/* Animated Mascot Illustration */}
          <div className="my-6 relative flex flex-col items-center animate-float">
            <div className="w-36 h-36 rounded-full bg-gradient-to-b from-slate-700 to-slate-900 border-4 border-violet-500/60 shadow-[0_0_35px_rgba(139,92,246,0.35)] flex items-center justify-center relative">
              {/* Headphones */}
              <div className="absolute -left-4 w-5 h-14 bg-rose-500 rounded-l-xl border-2 border-violet-300" />
              <div className="absolute -right-4 w-5 h-14 bg-rose-500 rounded-r-xl border-2 border-violet-300" />
              {/* LED Visor Screen */}
              <div className="w-26 h-14 px-4 bg-[#070B14] rounded-2xl border border-cyan-400/50 flex items-center justify-center gap-1.5 shadow-inner">
                {audioBars.map((height, idx) => (
                  <div
                    key={idx}
                    style={{ height: `${isRecording || isLoading ? height : 35}%` }}
                    className="w-2 bg-gradient-to-t from-cyan-500 to-violet-400 rounded-full transition-all duration-150"
                  />
                ))}
              </div>
            </div>
            {/* Floating Vinyl Base */}
            <div className="mt-3 w-32 h-8 rounded-full bg-slate-800 border border-cyan-500/40 flex items-center justify-center shadow-lg">
              <Disc3 className={`w-5 h-5 text-rose-400 ${isRecording || isLoading ? "animate-spin" : "animate-spin-slow"}`} />
            </div>
          </div>

          {/* Quick Prompt Examples */}
          <div className="w-full space-y-2">
            <p className="text-xs text-slate-400 font-medium">ลองกดตัวอย่างคำถาม:</p>
            {[
              "เพลงไทยที่ร้องว่า โต๊ะริม มีผู้หญิงชุดแดง",
              "เพลงสากลที่ฮึมว่า ดือ ดือ ดื๊อ ดือ ดือ ดื๊อ ไวบ์ซัมเมอร์",
              "เพลงแอบรักเพื่อน ไม่กล้าบอก กลัวเสียเขาไป",
            ].map((sample, idx) => (
              <button
                key={idx}
                onClick={() => handleSendText(sample)}
                className="w-full text-left text-xs bg-slate-900/90 hover:bg-violet-600/20 border border-slate-800 hover:border-violet-500/50 p-2.5 rounded-xl text-slate-300 transition"
              >
                “{sample}”
              </button>
            ))}
          </div>
        </aside>

        {/* Right Panel: Chat Interface */}
        <section className="lg:col-span-8 flex flex-col bg-[#131A2B] border border-slate-800/90 rounded-3xl overflow-hidden shadow-xl h-[75vh]">
          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-gradient-to-r from-violet-600 to-cyan-600 text-white rounded-br-sm"
                      : "bg-slate-900 border border-slate-800 text-slate-200 rounded-bl-sm"
                  }`}
                >
                  {msg.text}
                </div>

                {/* Song Result Card */}
                {msg.song && (
                  <div className="mt-2.5 w-full max-w-md bg-gradient-to-br from-slate-900 via-[#172036] to-slate-900 border border-cyan-500/40 rounded-2xl p-4 shadow-lg">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-violet-600 to-rose-500 flex items-center justify-center shrink-0">
                          <Music className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <span className="text-[11px] font-semibold text-cyan-400 uppercase tracking-wider">
                            ความแม่นยำ {msg.confidence || "95%"}
                          </span>
                          <h3 className="text-base font-bold text-white">{msg.song.title}</h3>
                          <p className="text-xs text-slate-300">
                            {msg.song.artist} • {msg.song.year} ({msg.song.genre})
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-300">
                      <span className="text-violet-400 font-medium">ท่อนที่ตรงกัน: </span>
                      “{msg.song.matchedLyric}”
                    </div>

                    <div className="mt-3 flex gap-2">
                      <a
                        href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                          `${msg.song.title} ${msg.song.artist}`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium bg-rose-600 hover:bg-rose-500 text-white py-2 rounded-xl transition"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> ฟังบน YouTube
                      </a>
                      <a
                        href={`https://open.spotify.com/search/${encodeURIComponent(
                          `${msg.song.title} ${msg.song.artist}`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 flex items-center justify-center gap-1.5 text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white py-2 rounded-xl transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> เปิด Spotify
                      </a>
                    </div>

                    {/* ส่วนแสดงตัวเลือกเพลงสำรอง กรณีเพลงหลักยังไม่ตรง */}
                    {msg.alternatives && msg.alternatives.length > 0 && (
                      <div className="mt-3.5 pt-3 border-t border-slate-700/60">
                        <p className="text-xs text-slate-400 mb-2">
                          ไม่ใช่เพลงนี้? ลองดูเพลงที่ใกล้เคียง:
                        </p>
                        <div className="space-y-1.5">
                          {msg.alternatives.map((alt, altIdx) => (
                            <div
                              key={altIdx}
                              className="flex items-center justify-between bg-slate-950/60 hover:bg-slate-800/80 px-3 py-2 rounded-xl text-xs border border-slate-800/80 transition"
                            >
                              <div className="truncate pr-2">
                                <span className="font-medium text-slate-200">{alt.title}</span>
                                <span className="text-slate-400"> • {alt.artist}</span>
                              </div>
                              <a
                                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                                  `${alt.title} ${alt.artist}`
                                )}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-cyan-400 hover:text-cyan-300 font-medium shrink-0"
                              >
                                ฟัง YouTube ↗
                              </a>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex items-center gap-2 text-xs text-cyan-400 animate-pulse">
                <Disc3 className="w-4 h-4 animate-spin" />
                <span>น้องเมโลกำลังค้นหาเพลงให้คุณ...</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input & Microphone Bar */}
          <div className="p-4 bg-slate-950/80 border-t border-slate-800 flex items-center gap-2.5">
            {!isRecording ? (
              <button
                onClick={startRecording}
                title="กดเพื่อฮึมทำนองเพลง"
                className="p-3 rounded-2xl bg-rose-500/20 hover:bg-rose-500 text-rose-400 hover:text-white border border-rose-500/40 transition shrink-0"
              >
                <Mic className="w-5 h-5" />
              </button>
            ) : (
              <button
                onClick={stopRecording}
                title="หยุดอัดเสียง"
                className="p-3 rounded-2xl bg-rose-600 text-white animate-pulse shrink-0"
              >
                <Square className="w-5 h-5" />
              </button>
            )}

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendText()}
              placeholder={
                isRecording
                  ? "กำลังฟังเสียงฮึม... กดปุ่มสี่เหลี่ยมสีแดงเมื่อฮึมเสร็จ"
                  : "พิมพ์เนื้อเพลงที่จำได้ คำอ่าน หรือความรู้สึกของเพลง..."
              }
              disabled={isRecording}
              className="flex-1 bg-slate-900 border border-slate-800 focus:border-violet-500 rounded-2xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none"
            />

            <button
              onClick={() => handleSendText()}
              disabled={isLoading || isRecording || !input.trim()}
              className="p-3 rounded-2xl bg-gradient-to-r from-violet-600 to-cyan-500 hover:opacity-90 disabled:opacity-40 text-white transition shrink-0"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}