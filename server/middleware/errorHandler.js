import multer from "multer";

export const notFound = (req, res) => {
    res.status(404).json({ message: "Not found" });
};

export const errorHandler = (err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
            return res.status(400).json({ message: "Uploaded file exceeds the size limit" });
        }
        if (err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE") {
            return res.status(400).json({ message: "Too many files or invalid media field" });
        }
        return res.status(400).json({ message: err.message });
    }
    if (err.name === "ValidationError" || err.name === "CastError") {
        return res.status(400).json({ message: err.message });
    }
    if (err.code === 11000) {
        return res.status(409).json({ message: "That already exists" });
    }
    if (err.status && err.status < 500) {
        return res.status(err.status).json({ message: err.message || "Bad request" });
    }

    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
};
