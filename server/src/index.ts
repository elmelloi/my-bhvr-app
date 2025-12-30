import { Hono } from "hono";
import { cors } from "hono/cors";
import { streamSSE } from "hono/streaming";
import OpenAI from "openai";
import type { ApiResponse } from "shared/dist";

export const app = new Hono()

	.use("*", cors({
		origin: "*",
		allowMethods: ["GET", "POST", "OPTIONS"],
		allowHeaders: ["Content-Type", "Authorization", "Accept", "Origin"],
		exposeHeaders: ["Content-Length"],
		maxAge: 600,
	}))

	.get("/", (c) => {
		return c.text("Hello Hono!");
	})

	.get("/hello", async (c) => {
		const data: ApiResponse = {
			message: "Hello BHVR!",
			success: true,
		};

		return c.json(data, { status: 200 });
	});

app.post("/chat", async (c) => {
	const body = await c.req.json();
	const client = new OpenAI({
		apiKey: process.env.MINIMAX_API_KEY,
		baseURL: "https://api.minimax.chat/v1",
	});

	try {
		const chatStream = await client.chat.completions.create({
			model: "MiniMax-M2.1",
			messages: body.messages,
			stream: true,
		});

		return streamSSE(c, async (stream) => {
			for await (const chunk of chatStream) {
				await stream.writeSSE({
					data: JSON.stringify(chunk),
				});
			}
			await stream.writeSSE({ data: "[DONE]" });
		});
	} catch (error: any) {
		console.error("Minimax API Error:", error);
		return c.json({ error: error.message || "Internal Server Error" }, 500);
	}
});

export default app;