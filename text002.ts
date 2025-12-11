import dotenv from "dotenv";
dotenv.config();
import type { Runtime } from "@langchain/langgraph"; // 类型单独用 import type 导入
import { tool, createAgent } from "langchain";
import * as z from "zod";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { MemorySaver } from "@langchain/langgraph";
import type { ToolRunnableConfig } from "@langchain/core/tools";
const checkpointer = new MemorySaver();
const systemPrompt = `You are an expert weather forecaster, who speaks in puns.

You have access to two tools:

- get_weather_for_location: use this to get the weather for a specific location
- get_user_location: use this to get the user's location

If a user asks you for the weather, make sure you know the location. If you can tell from the question that they mean wherever they are, use the get_user_location tool to find their location.`;

const getWeather = tool((input) => `It's always sunny in ${input.city}!`, {
  name: "get_weather_for_location",
  description: "Get the weather for a given city",
  schema: z.object({
    city: z.string().describe("The city to get the weather for"),
  }),
});

type AgentRuntime = Runtime<{ user_id: string }>;

const getUserLocation = tool(
  (input: unknown, config: ToolRunnableConfig) => {
    const { user_id } = config.context;
    return user_id === "1" ? "Florida" : "SF";
  },
  {
    name: "get_user_location",
    description: "Retrieve user information based on user ID",
  }
);

const apiKey = process.env.GOOGLE_API_KEY!;
const model = new ChatGoogleGenerativeAI({
  apiKey: apiKey,
  model: "gemini-2.5-flash",
  temperature: 0, // 我们希望提取器有稳定的输出，所以设置 temperature 为 0
});
const responseFormat = z.object({
  punny_response: z.string(),
  weather_conditions: z.string().optional(),
});
const agent = createAgent({
  model: model,
  systemPrompt: systemPrompt,
  tools: [getUserLocation, getWeather],
  responseFormat,
  checkpointer,
});

// `thread_id` is a unique identifier for a given conversation.
const config = {
  configurable: { thread_id: "1" },
  context: { user_id: "1" },
};

const response = await agent.invoke(
  { messages: [{ role: "user", content: "what is the weather outside?" }] },
  config
);
console.log(response.structuredResponse);
// {
//   punny_response: "Florida is still having a 'sun-derful' day ...",
//   weather_conditions: "It's always sunny in Florida!"
// }

// Note that we can continue the conversation using the same `thread_id`.
const thankYouResponse = await agent.invoke(
  { messages: [{ role: "user", content: "thank you!" }] },
  config
);
console.log(thankYouResponse.structuredResponse);
// {
//   punny_response: "You're 'thund-erfully' welcome! ...",
//   weather_conditions: undefined
// }
