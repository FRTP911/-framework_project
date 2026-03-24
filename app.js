const { createServer } = require("node:http");

let DEVICES = [
  { id: 1, device: "Smart Lamp", status: "on", room: "Kitchen" }
];

const PORT = process.env.PORT || 3000;
const HOSTNAME = process.env.HOSTNAME || "localhost";

const server = createServer((req, res) => {
  const method = req.method;
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const pathname = parsedUrl.pathname;

  res.setHeader("Content-Type", "application/json");

  // GET
  if (method === "GET" && pathname === "/devices") {
    const room = parsedUrl.searchParams.get("room");

    let result = [...DEVICES];

    if (room) {
      result = result.filter(d => d.room.toLowerCase() === room.toLowerCase());
    }

    res.statusCode = 200;
    return res.end(JSON.stringify(result));
  }

  // POST
  if (method === "POST" && pathname === "/devices") {
    let body = "";

    req.on("data", chunk => body += chunk);

    req.on("end", () => {
      const data = JSON.parse(body);

      if (!data.device || !data.room) {
        res.statusCode = 400;
        return res.end(JSON.stringify({ error: "device and room required" }));
      }

      const newDevice = {
        id: DEVICES.length + 1,
        device: data.device,
        status: data.status || "off",
        room: data.room
      };

      DEVICES.push(newDevice);

      res.statusCode = 201;
      res.end(JSON.stringify(newDevice));
    });

    return;
  }

  // PATCH
  if (method === "PATCH" && pathname.startsWith("/devices/")) {
    const id = parseInt(pathname.split("/")[2]);

    let body = "";

    req.on("data", chunk => body += chunk);

    req.on("end", () => {
      const index = DEVICES.findIndex(d => d.id === id);

      if (index === -1) {
        res.statusCode = 404;
        return res.end(JSON.stringify({ error: "Not found" }));
      }

      const updates = JSON.parse(body);

      delete updates.id;

      DEVICES[index] = { ...DEVICES[index], ...updates };

      res.end(JSON.stringify(DEVICES[index]));
    });

    return;
  }

  // DELETE
  if (method === "DELETE" && pathname.startsWith("/devices/")) {
    const id = parseInt(pathname.split("/")[2]);

    const before = DEVICES.length;
    DEVICES = DEVICES.filter(d => d.id !== id);

    if (DEVICES.length === before) {
      res.statusCode = 404;
      return res.end(JSON.stringify({ error: "Not found" }));
    }

    res.end(JSON.stringify({ message: "Deleted" }));
    return;
  }

  res.statusCode = 404;
  res.end(JSON.stringify({ error: "Route not found" }));
});

server.listen(PORT, HOSTNAME, () => {
  console.log(`Server running at http://${HOSTNAME}:${PORT}`);
});