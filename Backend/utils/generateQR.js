const QRCode = require("qrcode");
const crypto = require("crypto");

/**
 * Generate a unique QR token and its corresponding QR code image (base64).
 * @returns {Promise<{qrToken: string, qrCode: string}>}
 */
const generateQR = async () => {
    const qrToken = crypto.randomUUID();

    const qrCode = await QRCode.toDataURL(qrToken, {
        errorCorrectionLevel: "M",
        type: "image/png",
        width: 300,
        margin: 2,
        color: {
            dark: "#000000",
            light: "#ffffff",
        },
    });

    return { qrToken, qrCode };
};

module.exports = generateQR;
