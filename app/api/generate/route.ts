import { NextRequest, NextResponse } from "next/server";
// import { genAI } from "@/lib/gemini"; // Removed Gemini import
import { db, storage } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

const SILICONFLOW_API_KEY = process.env.SILICONFLOW_API_KEY;

export async function POST(req: NextRequest) {
    try {
        const { prompt } = await req.json();

        if (!prompt) {
            return NextResponse.json(
                { error: "Prompt is required" },
                { status: 400 }
            );
        }

        // Constructing a "sticker style" prompt enhancement
        const stickerPrompt = `minimalist line art sticker, black and white, meme style, white background, simple strokes, vector style, ${prompt}`;

        // Call SiliconFlow API
        const response = await fetch(
            "https://api.siliconflow.cn/v1/images/generations",
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${SILICONFLOW_API_KEY}`
                },
                body: JSON.stringify({
                    model: "black-forest-labs/FLUX.1-schnell",
                    prompt: stickerPrompt,
                    image_size: "1024x1024",
                    num_inference_steps: 4
                    // response_format: "b64_json" // Attempting to request base64 directly to match previous logic
                    // If SiliconFlow defaults to URL, we might need to adjust. 
                    // Let's assume URL for now as it's more common default, or try to see if we can get base64.
                    // OpenAI API default is url. Let's try to parse user provided spec. 
                    // User didn't specify response format. I'll default to extracting URL or downloading if needed.
                    // Actually, to make it consistent with Firebase upload, let's look for URL first.
                })
            }
        );

        if (!response.ok) {
            const errText = await response.text();
            console.error("SiliconFlow API Error:", errText);
            throw new Error(`SiliconFlow API Error: ${response.statusText} - ${errText}`);
        }

        const data = await response.json();
        // Expected OpenAI-like response: { created: ..., data: [{ url: "..." }] }

        let imageUrlToFetch = "";

        if (data.data && data.data[0] && data.data[0].url) {
            imageUrlToFetch = data.data[0].url;
        } else {
            console.error("Unexpected response format:", data);
            throw new Error("No image URL in response");
        }

        // Download the image to buffer to upload to Firebase
        const imageRes = await fetch(imageUrlToFetch);
        if (!imageRes.ok) throw new Error("Failed to download generated image");
        const arrayBuffer = await imageRes.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        // 2. Upload to Firebase Storage
        const filename = `stickers/${Date.now()}_${Math.random().toString(36).substring(7)}.png`;
        const bucket = storage.bucket();
        const file = bucket.file(filename);

        await file.save(buffer, {
            metadata: { contentType: "image/png" },
            public: true,
        });

        const publicUrl = file.publicUrl();

        // 3. Save to Firestore (Optional / Non-blocking for now)
        let firestoreId = "";
        try {
            const docRef = await db.collection("stickers").add({
                prompt,
                stickerPrompt,
                imageUrl: publicUrl,
                createdAt: FieldValue.serverTimestamp(),
                status: "generated",
            });
            firestoreId = docRef.id;
        } catch (dbError) {
            console.warn("Firestore write failed (likely disabled), but generation successful:", dbError);
            // We continue without failing the request
        }

        return NextResponse.json({
            success: true,
            imageUrl: publicUrl,
            id: firestoreId || "temp-id-no-db"
        });

    } catch (error: any) {
        console.error("Generation error:", error);
        return NextResponse.json(
            { error: error.message || "Internal Server Error" },
            { status: 500 }
        );
    }
}
