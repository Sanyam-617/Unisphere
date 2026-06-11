const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * Optional protect routes — verify JWT and attach user to req.user if present,
 * but do not block the request if token is missing or invalid.
 */
const optionalAuth = async (req, res, next) => {
    let token;

    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith("Bearer")
    ) {
        token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
        return next();
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = await User.findById(decoded.id);
        next();
    } catch (error) {
        // Continue even if token is invalid
        next();
    }
};

module.exports = optionalAuth;
