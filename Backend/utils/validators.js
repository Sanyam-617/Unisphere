/**
 * Input validation helpers for common fields.
 * Lightweight validation — no external library needed.
 */

/**
 * Validate email format
 * @param {string} email
 * @returns {boolean}
 */
const isValidEmail = (email) => {
    const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
    return emailRegex.test(email);
};

/**
 * Validate MongoDB ObjectId format
 * @param {string} id
 * @returns {boolean}
 */
const isValidObjectId = (id) => {
    return /^[0-9a-fA-F]{24}$/.test(id);
};

/**
 * Validate required fields exist in request body
 * @param {Object} body - req.body
 * @param {string[]} fields - Array of required field names
 * @returns {{isValid: boolean, missing: string[]}}
 */
const validateRequired = (body, fields) => {
    const missing = fields.filter(
        (field) =>
            body[field] === undefined ||
            body[field] === null ||
            body[field] === ""
    );
    return {
        isValid: missing.length === 0,
        missing,
    };
};

/**
 * Validate that a value is within an allowed enum
 * @param {string} value
 * @param {string[]} allowedValues
 * @returns {boolean}
 */
const isValidEnum = (value, allowedValues) => {
    return allowedValues.includes(value);
};

/**
 * Sanitize string — trim whitespace and remove dangerous characters
 * @param {string} str
 * @returns {string}
 */
const sanitizeString = (str) => {
    if (typeof str !== "string") return str;
    return str.trim().replace(/[<>]/g, "");
};

module.exports = {
    isValidEmail,
    isValidObjectId,
    validateRequired,
    isValidEnum,
    sanitizeString,
};
