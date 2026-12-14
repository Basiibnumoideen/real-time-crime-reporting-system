export const notFound = (req, res) => {
    res.status(404).json({ message: "Not found" });
};

export const errorHandler = (err, req, res, next) => {
    if (err.name === "ValidationError" || err.name === "CastError") {
        return res.status(400).json({ message: err.message });
    }
    if (err.code === 11000) return res.status(409).json({ message: "That already exists" });
    if (err.status < 500) return res.status(err.status).json({ message: "Bad request" });

    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
};