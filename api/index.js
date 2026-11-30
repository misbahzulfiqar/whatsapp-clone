let server;

try {
  server = require("../server/src/vercel-server");
} catch (error) {
  console.error("Function failed to load:", error);
  server = (req, res) => {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({
        success: false,
        message: error?.message || "Function failed to load",
      })
    );
  };
}

module.exports = server;
