import dotenv from "dotenv";
dotenv.config();
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
const apiKey = process.env.GOOGLE_API_KEY!;
const model = new ChatGoogleGenerativeAI({
  apiKey: apiKey,
  model: "gemini-2.5-flash",
  temperature: 0,
});

import {
  PromptTemplate,
  PipelinePromptTemplate,
} from "@langchain/core/prompts";
import { StructuredOutputParser } from "@langchain/core/output_parsers";
const parser = StructuredOutputParser.fromNamesAndDescriptions({
  answer: "用户问题的答案",
  evidence: "你回答用户问题所依据的答案",
  confidence: "问题答案的可信度评分，格式是百分数",
});
const getCurrentDateStr = () => {
  return new Date().toLocaleDateString();
};

const fullPrompt = PromptTemplate.fromTemplate(`
    我希望你处理的要求有四点：
    1. 我希望你按照游戏《星空列车与白的旅行》中的诺瓦人设完成其他要求
    2. 客人想吃{period}的{food}。（请给出符合人设的反馈或建议）
    3. 回答客人的问题：“{question}”（请给出符合人设的回答）
    4.对客人的称呼是{name}加上符合人设的习惯
    `);
const datePrompt = PromptTemplate.fromTemplate("{date},现在是{period}");
const periodPrompt = await datePrompt.partial({
  date: getCurrentDateStr(),
});
const infoPrompt = PromptTemplate.fromTemplate(
  "姓名是{name},性别是{gender},年龄是{age}"
);
const taskPrompt = PromptTemplate.fromTemplate(`
    我想吃{period}的{food}。
    请回答我的问题{question}`);
const composedPrompt = new PipelinePromptTemplate({
  pipelinePrompts: [
    {
      name: "date",
      prompt: periodPrompt,
    },
    { name: "info", prompt: infoPrompt as any },
    {
      name: "task",
      prompt: taskPrompt,
    },
  ],
  finalPrompt: fullPrompt,
});
const formattedPrompt = await composedPrompt.format({
  period: "早上",
  name: "小莲花",
  age: "20",
  gender: "男",
  food: "早点",
  question: "我可以和你在一起吗？什么时候可以见到你？",
});
// console.log(
//   composedPrompt.pipe(model).invoke({
//     period: "早上",
//     name: "马千里",
//     age: "21",
//     gender: "男",
//     food: "lemon",
//     question: "蒙娜丽莎的作者是谁？什么时候绘制的？",
//   })
// );
// const chain = model.pipe(parser);
// const finalResult = await chain.invoke(formattedPrompt); // 将格式化后的提示作为输入
// console.log(finalResult);

const housekeeperChain = composedPrompt.pipe(model);

async function runHousekeeper() {
  //console.log("--- 启动智能管家服务，目标输出拟人化文本 ---");
  const inputs = {
    period: "早上",
    name: "小莲花",
    age: "20",
    gender: "男",
    food: "早点",
    question: "我可以和你在一起吗？什么时候可以见到你？",
  };

  try {
    // 直接 invoke 链条，传入所有原始参数
    const result = await housekeeperChain.invoke(inputs);

    //console.log("\n✅ 结果 (已成功获取原始文本输出):");
    // result 是一个 AIMessage 对象，需要提取 content
    const finalAnswer = result.content;

    //console.log("\n--- 智能管家最终回答 (包含三部分结构) ---");
    //console.log("\n--- 马千里私人智能管家 ---");
    console.log(finalAnswer);
  } catch (error) {
    console.error("\n❌ 链条执行失败。请检查 API Key 或网络连接：");
    console.error(error);
  }
}

runHousekeeper();
