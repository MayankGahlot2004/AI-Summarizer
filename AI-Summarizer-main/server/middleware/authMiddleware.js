const jwt = require("jsonwebtoken");

function authMiddleware(req, res, next) {
  const header = req.headers.authorization;

  if (!header) {
    return res.status(401).json({ error: "Access denied. No token provided." });
  }

  // Support both "Bearer <token>" and a raw token in the header.
  const token = header.startsWith("Bearer ") ? header.slice(7) : header;

  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is not set on the server.");
    return res.status(500).json({ error: "Server misconfiguration." });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({ error: "Session expired. Please log in again." });
    }
    return res.status(401).json({ error: "Invalid token." });
  }
}

module.exports = authMiddleware;
