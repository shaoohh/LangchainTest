import dotenv from "dotenv";
import { z } from "zod"; // 导入 Zod
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import {
  PromptTemplate,
  PipelinePromptTemplate,
} from "@langchain/core/prompts";
import { RunnableSequence } from "@langchain/core/runnables"; // 导入 RunnableSequence

dotenv.config();

// --- 1. 模型初始化 ---
const apiKey = process.env.GOOGLE_API_KEY!;
const model = new ChatGoogleGenerativeAI({
  apiKey: apiKey,
  model: "gemini-2.5-flash",
  temperature: 0,
});

// --- 2. 结构化输出模式定义 (Zod) ---
const outputSchema = z.object({
  answer: z.string().describe("根据用户问题和上下文给出的最终答案"),
  evidence: z.string().describe("模型回答用户问题所依据的上下文信息和推理过程"),
  confidence: z
    .string()
    .describe("对问题答案的可信度评分，格式必须是百分数，例如 '95%'"),
});

// 将结构化输出能力附加到模型上
const structuredModel = model.withStructuredOutput(outputSchema, {
  name: "housekeeper_response",
  method: "json",
});

// --- 3. 辅助函数 ---
const getCurrentDateStr = () => {
  return new Date().toLocaleDateString(); // 例如：2025/11/5
};

// --- 4. Prompt 模板定义 (PipelinePromptTemplate) ---

// 最终提示模板：它接收 date, info, task 三个变量
const fullPrompt = PromptTemplate.fromTemplate(`
    你是一个智能管家，今天是{date}，你的主人的信息是{info}。
    你必须严格根据上下文和下面的任务，完成主人的需求，并以指定JSON格式输出。
    任务：{task}`);

// a) datePrompt: 负责填充 {date} 变量
const datePrompt = PromptTemplate.fromTemplate("今天是{date},现在是{period}。");
const periodPrompt = await datePrompt.partial({
  date: getCurrentDateStr(),
});

// b) infoPrompt: 负责填充 {info} 变量
const infoPrompt = PromptTemplate.fromTemplate(
  "主人姓名是{name},性别是{gender},年龄是{age}。"
);

// c) taskPrompt: 负责填充 {task} 变量
const taskPrompt = PromptTemplate.fromTemplate(`
    主人说：我想吃{period}的{food}。
    主人问：请回答我的问题：“{question}”`);

// 组合管道：将子模板的输出作为最终模板的输入变量
const composedPrompt = new PipelinePromptTemplate({
  finalPrompt: fullPrompt,
  // 使用 as any 暂时绕过 PipelinePromptTemplate 在复杂场景下的类型推断问题
  pipelinePrompts: [
    { name: "date", prompt: periodPrompt as any },
    { name: "info", prompt: infoPrompt as any },
    { name: "task", prompt: taskPrompt as any },
  ],
});

// --- 5. LCEL 链条构建 ---
// 完整流程：原始输入 -> 组合 Prompt -> 结构化模型
const housekeeperChain = composedPrompt.pipe(structuredModel);

// --- 6. 执行调用 ---
async function runHousekeeper() {
  console.log("--- 启动智能管家服务 ---");
  const inputs = {
    period: "早上", // 用于 datePrompt 和 taskPrompt
    name: "马千里", // 用于 infoPrompt
    age: "21", // 用于 infoPrompt
    gender: "男", // 用于 infoPrompt
    food: "柠檬", // 用于 taskPrompt
    question: "蒙娜丽莎的作者是谁？什么时候绘制的？", // 用于 taskPrompt
  };

  try {
    const result = await housekeeperChain.invoke(inputs);

    console.log("\n✅ 结果 (已解析为 JSON 对象):");
    console.log(result);

    console.log("\n--- 结构化答案摘要 ---");
    console.log(`问题答案: ${result.answer}`);
    console.log(`可信度: ${result.confidence}`);
  } catch (error) {
    console.error("\n❌ 链条执行失败或解析错误：");
    console.error(error);
  }
}

runHousekeeper();
