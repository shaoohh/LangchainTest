import dotenv from "dotenv";
// 先加载环境变量（确保在使用 process.env 前执行）
dotenv.config();

import {
  ChatGoogleGenerativeAI,
  GoogleGenerativeAIEmbeddings,
} from "@langchain/google-genai";
import { TextLoader } from "@langchain/classic/document_loaders/fs/text";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { FaissStore } from "@langchain/community/vectorstores/faiss";
// 检查 API Key 是否存在（避免运行时错误）
if (!process.env.GOOGLE_API_KEY) {
  throw new Error("请在 .env 文件中设置 GOOGLE_API_KEY");
}

// 初始化模型（当前代码中未使用，可保留或删除）
const model = new ChatGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_API_KEY,
  model: "gemini-2.5-flash",
  temperature: 0,
});
const embeddings = new GoogleGenerativeAIEmbeddings();

// 加载并处理文档
async function processDocuments() {
  try {
    // 加载文本文件（注意路径是否正确）
    const loader = new TextLoader("kong.txt");
    const docs = await loader.load();

    // 分割文档
    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize: 100, // 每个 chunk 的字符数
      chunkOverlap: 20, // 相邻 chunk 的重叠字符数
    });

    const splitDocs = await splitter.splitDocuments(docs);
    console.log(splitDocs[1]);
    //const res = await embeddings.embedQuery(splitDocs[1]!.pageContent);
    //console.log(res);

    // 创建 Faiss 向量存储并添加文档
    const vectorstore = await FaissStore.fromDocuments(splitDocs, embeddings);

    // 保存向量存储
    await vectorstore.save("./docstore.json");
    const retriever = vectorstore.asRetriever(2);
    const res = await retriever.invoke("茴香豆是做什么用的");
    // 可以进行相似度搜索
    const results = await vectorstore.similaritySearch("你的查询", 4);
    console.log("相似度搜索结果:", results);
  } catch (error) {
    console.error("处理文档时出错：", error);
  }
}

// 执行异步函数
processDocuments();
