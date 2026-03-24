const { NODE_ENV } = require("./config");

function log(level, method, url, status) {
  const time = new Date().toISOString();

  // production → тільки помилки
  if (NODE_ENV === "production" && status < 400) return;

  console.log(`${time} | ${level} | ${method} | ${url} | ${status}`);
}

module.exports = log;