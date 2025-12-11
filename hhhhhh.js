class AsyncSemaphore {
  constructor(initialValue) {
    this.value = initialValue;
    this.waitQueue = [];
  }
  async acquire() {
    if (this.value > 0) {
      this.value--;
      return Promise.resolve(true);
    }
    return new Promise((resolve) => {
      this.waitQueue.push(resolve);
    });
  }
  async release() {
    if (this.waitQueue.length > 0) {
      const resolve = this.waitQueue.shift();
      resolve(true);
    } else {
      this.value++;
    }
    return Promise.resolve(true);
  }
}
class Mutex extends AsyncSemaphore {
  constructor() {
    super(1);
  }
}
const BUFFER_SIZE = 5;
const MAX_ITEMS = 20;
const buffer = [];
const empty = new AsyncSemaphore(BUFFER_SIZE);
const full = new AsyncSemaphore(0);
const mutex = new Mutex();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function producer() {
  for (let i = 0; i < MAX_ITEMS; i++) {
    const item = `物品-${i}`;
    await sleep(Math.random() * 500 + 100);
    await empty.acquire();
    await mutex.acquire();
    buffer.push(item);
    console.log(`🟢 [生产者] 生产了 ${item}。缓冲区: [${buffer.join(", ")}]`);
    await mutex.release();
    await full.release();
  }
}
async function consumer() {
  for (let i = 0; i < MAX_ITEMS; i++) {
    await full.acquire();
    await mutex.acquire();
    const item = buffer.shift();
    console.log(`🔴 [消费者] 消费了 ${item}。缓冲区: [${buffer.join(", ")}]`);
    await mutex.release();
    await empty.release();
    await sleep(Math.random() * 800 + 200);
  }
}
async function main() {
  console.log(`--- 生产者-消费者问题 (缓冲区大小: ${BUFFER_SIZE}) ---`);
  await Promise.all([producer(), consumer()]);
  console.log("--- 所有物品生产和消费完毕 ---");
}
main();
