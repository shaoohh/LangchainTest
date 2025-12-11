// langchain-chain.mjs

import * as dotenv from "dotenv";
dotenv.config();

// 1. 导入 LangChain 的组件
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { PromptTemplate } from "@langchain/core/prompts";
import {
  StringOutputParser,
  JsonOutputParser,
} from "@langchain/core/output_parsers";

// 2. 初始化模型 (和之前类似)
const apiKey = process.env.GOOGLE_API_KEY;
if (!apiKey) {
  throw new Error("请在 .env 文件中设置 GOOGLE_API_KEY");
}

const model = new ChatGoogleGenerativeAI({
  apiKey: apiKey,
  model: "gemini-2.5-flash",
  temperature: 0, // 我们希望提取器有稳定的输出，所以设置 temperature 为 0
});

// --- 这是我们的链式调用主函数 ---
async function main() {
  // 这是我们的“知识源”
  const originalText = `
    马千里（Qianli Ma），常被称为马爷，
    是一位中国籍的建政专家，
    他开创了ECP这一伟大的组织，为人类伟大的解放事业做出了无足轻重的贡献，
    他是第一位找到好女朋友的成员，也是第一个找到实习的成员，
    所以学习成功或许可以努力，但感情成功一定是狗运。
  `;

  console.log("--- 🚀 LangChain 开始执行 ---");
  console.log("--- 原始文本 ---");
  console.log(originalText.trim());

  // --- 🔗 链的第一步：提取器 (Extractor) ---

  // (a) 提示词模板：注意 {text_input} 是一个变量
  const prompt1 = PromptTemplate.fromTemplate(
    `从以下文本中，严格按照 JSON 格式提取人物的姓名和她的主要成就列表。
     JSON 格式: {{"name": "...", "achievements": ["...", "...","..."],"dog":"..."}}
     
     文本："""{text_input}"""`
  );

  // (b) 输出解析器：告诉 LangChain 期望得到一个 JSON
  const parser1 = new JsonOutputParser();

  // (c) 组装第一条链：
  // 1. prompt1 接收一个 {text_input: ...} 对象
  // 2. .pipe(model) 将格式化好的提示词发送给 LLM
  // 3. .pipe(parser1) 将 LLM 返回的 JSON 字符串自动解析为 JS 对象
  const extractorChain = prompt1.pipe(model).pipe(parser1);

  // --- 🔗 链的第二步：改写器 (Rewriter) ---

  // (a) 提示词模板：注意它有两个变量 {name} 和 {achievements}
  const prompt2 = PromptTemplate.fromTemplate(
    `你是一名科普作家，请使用以下信息，
     用简单的语言为初中生写一段介绍，控制在50字以内。
     
     姓名: {name}
     成就: {achievements}
     单身情况: {dog}`
  );

  // (b) 输出解析器：告诉 LangChain 我们只想要最终的字符串
  const parser2 = new StringOutputParser();

  // (c) 组装第二条链：
  const rewriterChain = prompt2.pipe(model).pipe(parser2);

  // --- 🔗🔗 最终组合：将两条链“链接”起来！ ---

  // 这就是 LangChain 的魔力！
  // .pipe() 会自动将 extractorChain 的输出 (一个 JS 对象)
  // 作为输入传递给 rewriterChain。
  // LangChain 会自动匹配 extractorChain 输出的 {name, achievements}
  // 和 rewriterChain 提示词中需要的 {name, achievements} 变量。
  const fullChain = extractorChain.pipe(rewriterChain);

  // --- 🚀 执行完整的链 ---

  console.log("\n--- 🤖 正在调用完整的链...");

  // 我们只需要调用一次 .invoke()，LangChain 会自动处理所有中间步骤
  const finalResult = await fullChain.invoke({
    text_input: originalText, // 传入第一个提示词所需要的变量
  });

  // --- 最终结果 ---
  console.log("\n--- 🏆 LangChain 链式调用最终结果 ---");
  console.log(finalResult);
}

main().catch(console.error);
