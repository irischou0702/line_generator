"use client";

import { useState } from 'react';

const MOCK_STICKERS = Array.from({ length: 12 }).map((_, i) => ({
  id: i,
  title: `Sticker ${i + 1}`,
  price: "Line Coin 50",
  // Using a simple color block as placeholder to avoid Next.js Image config errors for now
  color: `hsl(0, 0%, ${95 - (i % 5) * 5}%)`,
}));

export default function Home() {
  const [isCreating, setIsCreating] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!prompt) return;
    setIsCreating(true);
    setGeneratedImage(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();
      if (data.success) {
        setGeneratedImage(data.imageUrl);
      } else {
        alert("Generation failed: " + data.error);
      }
    } catch (e) {
      console.error(e);
      alert("Error generating sticker");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-black font-sans selection:bg-black selection:text-white">
      {/* Header / Nav */}
      <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-4 bg-white/80 backdrop-blur-md border-b border-black/5">
        <h1 className="text-xl font-bold tracking-tighter">STICKER.AI</h1>
        <nav className="flex gap-4 text-sm font-medium">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Describe your sticker..."
              className="border border-black/20 px-3 py-1 rounded-sm text-sm w-48 focus:outline-none focus:border-black transition-colors"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={isCreating}
            />
            <button
              onClick={handleCreate}
              disabled={isCreating}
              className="bg-black text-white px-4 py-1 rounded-sm hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isCreating ? "Generating..." : "Create"}
            </button>
          </div>
          <button className="hover:underline underline-offset-4">Gallery</button>
        </nav>
      </header>

      <main className="pt-24 px-6 pb-20 max-w-7xl mx-auto">
        {/* Featured / Generated Result Section */}
        <section className="mb-16 py-10 border-b border-black">
          {generatedImage ? (
            <div className="flex flex-col items-center gap-6 animate-in fade-in zoom-in duration-500">
              <h2 className="text-2xl font-bold tracking-tighter">GENERATED RESULT</h2>
              <div className="relative w-64 h-64 border-2 border-dashed border-black flex items-center justify-center bg-zinc-50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={generatedImage} alt="Generated Sticker" className="w-full h-full object-contain" />
              </div>
              <p className="text-zinc-500 text-sm">Right click to save or continue generating.</p>
            </div>
          ) : (
            <>
              <h2 className="text-4xl md:text-6xl font-black mb-6 tracking-tighter decoration-black underline-offset-8">
                GENERATE <br /> ULTRA-ABSTRACT STICKERS.
              </h2>
              <p className="text-lg max-w-xl leading-relaxed text-zinc-600">
                Create unique, expressive, and minimalist stickers for LINE using advanced AI.
                Review before you publish.
              </p>
            </>
          )}
        </section>

        {/* Grid Layout */}
        <section>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-12">
            {MOCK_STICKERS.map((sticker) => (
              <div key={sticker.id} className="group cursor-pointer flex flex-col gap-3">
                <div className="relative aspect-square overflow-hidden border border-black/10 bg-zinc-50 group-hover:border-black transition-colors duration-300">
                  {/* Image Placeholder */}
                  <div
                    className="absolute inset-0 flex items-center justify-center text-zinc-400 font-mono text-xs"
                    style={{ backgroundColor: sticker.color }}
                  >
                    IMG PREVIEW
                  </div>
                  {/* Hover Overlay */}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors duration-300" />
                </div>
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-wide group-hover:underline">
                      {sticker.title}
                    </h3>
                    <p className="text-xs text-zinc-500">{sticker.price}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
