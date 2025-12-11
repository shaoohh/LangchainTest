import dotenv from "dotenv";
dotenv.config();
import { createAgent, tool } from "langchain";
import * as z from "zod";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
const getWeather = tool((input) => `It's always sunny in ${input.city}!`, {
  name: "get_weather",
  description: "Get the weather for a given city",
  schema: z.object({
    city: z.string().describe("The city to get the weather for"),
  }),
});
const apiKey = process.env.GOOGLE_API_KEY;
const model = new ChatGoogleGenerativeAI({
  apiKey: apiKey,
  model: "gemini-2.5-flash",
  temperature: 0, // 我们希望提取器有稳定的输出，所以设置 temperature 为 0
});

const agent = createAgent({
  model: model,
  tools: [getWeather],
});

// console.log(
//   await agent.invoke({
//     messages: [{ role: "user", content: "What's the weather in Tokyo?" }],
//   })
// );
const result = await agent.invoke({
  messages: [{ role: "user", content: "What's the weather in Tokyo?" }],
});
console.log("最终回复：", result.messages[result.messages.length - 1].content);
