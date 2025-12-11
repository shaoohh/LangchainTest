import http from "http";
import crypto from "crypto";

// --- 模拟数据 ---
// 你可以随时修改这个 content 变量的内容，来模拟“服务器端文件更新了”
const resourceContent = JSON.stringify({
  data: "我是重要数据，初始版本 v1.0",
  updateTime: Date.now(),
});

const PORT = 3000;

const server = http.createServer((req, res) => {
  const { url, method } = req;
  console.log(
    `[${new Date().toLocaleTimeString()}] 收到请求: ${method} ${url}`
  );

  // 1. 首页 (Dashboard)
  if (url === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>浏览器缓存实战</title>
        <style>
          body { font-family: sans-serif; padding: 20px; }
          .card { border: 1px solid #ccc; padding: 15px; margin-bottom: 20px; border-radius: 8px; }
          button { padding: 10px 20px; cursor: pointer; background: #007bff; color: white; border: none; border-radius: 4px; }
          button:hover { background: #0056b3; }
          code { background: #f4f4f4; padding: 2px 5px; border-radius: 3px; }
          #result { margin-top: 10px; color: green; font-weight: bold; }
        </style>
      </head>
      <body>
        <h1>缓存机制实验室</h1>
        <p>请打开 Chrome 开发者工具 (F12) -> Network 面板进行观察。</p>
        
        <div class="card">
          <h3>实验 A：强缓存 (Strong Cache)</h3>
          <p>策略：<code>max-age=10</code> (10秒内直接读内存，不发请求)</p>
          <button onclick="fetchData('/strong')">请求强缓存接口</button>
        </div>

        <div class="card">
          <h3>实验 B：协商缓存 (Negotiated Cache)</h3>
          <p>策略：<code>ETag + no-cache</code> (每次都问服务器，内容没变返 304)</p>
          <button onclick="fetchData('/negotiated')">请求协商缓存接口</button>
        </div>

        <div id="result">准备就绪...</div>

        <script>
          async function fetchData(path) {
            const resultDiv = document.getElementById('result');
            resultDiv.innerText = '正在请求...';
            try {
              const start = performance.now();
              const res = await fetch(path);
              const data = await res.text();
              const end = performance.now();
              
              resultDiv.innerText = \`状态码: \${res.status} | 耗时: \${(end - start).toFixed(2)}ms | 内容: \${data}\`;
            } catch (err) {
              resultDiv.innerText = '请求失败';
            }
          }
        </script>
      </body>
      </html>
    `);
  }

  // 2. 强缓存接口
  else if (url === "/strong") {
    // 设置强缓存：10秒内有效
    res.setHeader("Cache-Control", "max-age=10");
    // 设置响应头以便观察
    res.setHeader("Content-Type", "text/plain; charset=utf-8");

    // 返回当前时间，证明是何时生成的
    res.end(`服务器生成时间: ${new Date().toLocaleTimeString()}`);
  }

  // 3. 协商缓存接口 (ETag)
  else if (url === "/negotiated") {
    // 必须设置 no-cache，告诉浏览器：“虽然我有缓存，但你每次必须来问我一下”
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Content-Type", "application/json; charset=utf-8");

    // 计算当前内容的指纹 (Hash)
    const hash = crypto.createHash("md5").update(resourceContent).digest("hex");
    console.log("  -> 服务器当前资源 Hash:", hash);

    // 获取客户端带过来的指纹
    const ifNoneMatch = req.headers["if-none-match"];
    console.log("  -> 客户端请求头 If-None-Match:", ifNoneMatch || "无");

    // 对比指纹
    if (ifNoneMatch === hash) {
      console.log("  -> 命中协商缓存！返回 304");
      res.statusCode = 304; // Not Modified
      res.end(); // 304 响应不包含实体内容
      return;
    }

    console.log("  -> 未命中或首次请求。返回 200");
    res.setHeader("ETag", hash); // 下发新的指纹
    res.end(resourceContent);
  } else {
    res.statusCode = 404;
    res.end("Not Found");
  }
});

server.listen(PORT, () => {
  console.log(`\n🚀 服务器已启动: http://localhost:${PORT}`);
  console.log("请在浏览器中访问该地址进行测试。\n");
});
