const { createServer } = require("node:http");
const config = require("./config");
const log = require("./logger");

let DEVICES = [
  { id: 1, device: "Smart Lamp", status: "on", room: "Kitchen" }
];

const server = createServer((req, res) => {
  const method = req.method;
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = parsedUrl.pathname;

  res.setHeader("Content-Type", "application/json");

  // ===== GET /devices =====
  if (method === "GET" && pathname === "/devices") {
    const room = parsedUrl.searchParams.get("room");

    let result = [...DEVICES];

    if (room) {
      result = result.filter(d =>
        d.room.toLowerCase() === room.toLowerCase()
      );
    }

    res.statusCode = 200;
    log("INFO", method, pathname, 200);

    return res.end(JSON.stringify(result));
  }

  // ===== POST /devices =====
  if (method === "POST" && pathname === "/devices") {
    let body = "";

    req.on("data", chunk => (body += chunk));

    req.on("end", () => {
      try {
        const data = JSON.parse(body);

        if (!data.device || !data.room) {
          res.statusCode = 400;
          log("ERROR", method, pathname, 400);
          return res.end(
            JSON.stringify({ error: "device and room required" })
          );
        }

        const newDevice = {
          id: DEVICES.length + 1,
          device: data.device,
          status: data.status || "off",
          room: data.room
        };

        DEVICES.push(newDevice);

        res.statusCode = 201;
        log("INFO", method, pathname, 201);

        res.end(JSON.stringify(newDevice));
      } catch (err) {
        res.statusCode = 400;
        log("ERROR", method, pathname, 400);
        res.end(JSON.stringify({ error: "Invalid JSON" }));
      }
    });

    return;
  }

  // ===== PATCH /devices/:id =====
  if (method === "PATCH" && pathname.startsWith("/devices/")) {
    const id = parseInt(pathname.split("/")[2]);

    let body = "";

    req.on("data", chunk => (body += chunk));

    req.on("end", () => {
      try {
        const index = DEVICES.findIndex(d => d.id === id);

        if (index === -1) {
          res.statusCode = 404;
          log("ERROR", method, pathname, 404);
          return res.end(JSON.stringify({ error: "Not found" }));
        }

        const updates = JSON.parse(body);

        // валідація полів
        const allowed = ["device", "status", "room"];
        for (let key of Object.keys(updates)) {
          if (!allowed.includes(key)) {
            res.statusCode = 400;
            log("ERROR", method, pathname, 400);
            return res.end(
              JSON.stringify({ error: `Invalid field: ${key}` })
            );
          }
        }

        delete updates.id;

        DEVICES[index] = { ...DEVICES[index], ...updates };

        res.statusCode = 200;
        log("WARN", method, pathname, 200);

        res.end(JSON.stringify(DEVICES[index]));
      } catch (err) {
        res.statusCode = 400;
        log("ERROR", method, pathname, 400);
        res.end(JSON.stringify({ error: "Invalid JSON" }));
      }
    });

    return;
  }

  // ===== DELETE /devices/:id =====
  if (method === "DELETE" && pathname.startsWith("/devices/")) {
    const id = parseInt(pathname.split("/")[2]);

    const before = DEVICES.length;
    DEVICES = DEVICES.filter(d => d.id !== id);

    if (DEVICES.length === before) {
      res.statusCode = 404;
      log("ERROR", method, pathname, 404);
      return res.end(JSON.stringify({ error: "Not found" }));
    }

    res.statusCode = 200;
    log("INFO", method, pathname, 200);

    return res.end(JSON.stringify({ message: "Deleted" }));
  }

  // ===== GET /health =====
  if (method === "GET" && pathname === "/health") {
    res.statusCode = 200;

    log("INFO", method, pathname, 200);

    return res.end(
      JSON.stringify({
        pid: process.pid,
        nodeVersion: process.version,
        platform: process.platform,
        uptime: process.uptime(),
        memoryUsage: process.memoryUsage()
      })
    );
  }

  // ===== 404 =====
  res.statusCode = 404;
  log("ERROR", method, pathname, 404);

  res.end(JSON.stringify({ error: "Route not found" }));
});

// ===== graceful shutdown =====
function gracefulShutdown(signal) {
  console.log(`Received ${signal}`);

  server.close(() => {
    console.log("Server closed");
    process.exit(0);
  });

  setTimeout(() => {
    console.error("Force shutdown");
    process.exit(1);
  }, 10000);
}

// ===== signals =====
process.on("SIGINT", gracefulShutdown);
process.on("SIGTERM", gracefulShutdown);

// ===== global errors =====
process.on("uncaughtException", err => {
  console.error("Uncaught Exception:", err.message);
  gracefulShutdown("uncaughtException");
});

process.on("unhandledRejection", err => {
  console.error("Unhandled Rejection:", err);
  gracefulShutdown("unhandledRejection");
});

// ===== start server =====
server.listen(config.PORT, config.HOSTNAME, () => {
  console.log(
    `Server running at http://${config.HOSTNAME}:${config.PORT}`
  );
});
