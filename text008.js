const { rejects } = require("assert");
const { resolve } = require("path");

class Scheduler {
  constructor(limit) {
    this.limit = limit;
    this.queue = [];
    this.runningCount = 0;
  }
  add(taskFactory) {
    return new Promise((resolve, reject) => {
      const task = () => {
        this.runningCount++;
        taskFactory()
          .then(resolve)
          .catch(reject)
          .finally(() => {
            this.runningCount--;
            this._next();
          });
      };
      this.queue.push(task);
      this._next();
    });
  }
  _next() {
    if (this.runningCount < this.limit && this.queue.length > 0) {
      const task = this.queue.shift();
      task();
    }
  }
}

const scheduler = new Scheduler(2);
const timeout = (time) => new Promise((r) => setTimeout(r, time));
const addTask = (time, order) => {
  scheduler.add(() => timeout(time)).then(() => console.log(order));
};
addTask(1000, "1");
addTask(500, "2");
addTask(300, "3");
addTask(400, "4");

function myPromiseAll(promises) {
  return new Promise((resolve, reject) => {
    if (!Array.isArray(promises)) {
      return reject(new TypeError("Argument is not array"));
    }
    const results = [];
    let count = 0;
    const total = promises.length;
    if (total === 0) {
      return resolve([]);
    }
    promises.forEach((item, index) => {
      Promise.resolve(item).then(
        (value) => {
          results[index] = value;
          count++;
          if (count === total) {
            resolve(results);
          }
        },
        (reason) => {
          reject(reason);
        }
      );
    });
  });
}
