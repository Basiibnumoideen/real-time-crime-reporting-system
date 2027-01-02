import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import multer from "multer";
import sharp from "sharp";
import { v2 as cloudinary } from "cloudinary";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_DIR = path.resolve(__dirname, "../uploads");

const MAX_PHOTOS = 3;
const MAX_VIDEOS = 1;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 20 * 1024 * 1024;

const IMAGE_MIMES = new Set(["image/jpeg", "image/jpg", "image/png"]);
const VIDEO_MIMES = new Set(["video/mp4"]);

const hasCloudinaryConfig = () =>
    Boolean(
        process.env.CLOUDINARY_CLOUD_NAME &&
            process.env.CLOUDINARY_API_KEY &&
            process.env.CLOUDINARY_API_SECRET
    );

const configureCloudinary = () => {
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
    });
};

const createBadRequest = (message) => {
    const err = new Error(message);
    err.status = 400;
    return err;
};

const isJpegBuffer = (buf) => buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
const isPngBuffer = (buf) =>
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a;
const isMp4Buffer = (buf) => buf.length >= 8 && buf.subarray(4, 8).toString("ascii") === "ftyp";

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        files: MAX_PHOTOS + MAX_VIDEOS,
        fileSize: MAX_VIDEO_BYTES,
    },
    fileFilter: (req, file, cb) => {
        if (file.fieldname === "photos") {
            if (!IMAGE_MIMES.has(file.mimetype)) {
                return cb(createBadRequest("Photos must be JPG or PNG files"));
            }
            return cb(null, true);
        }
        if (file.fieldname === "video") {
            if (!VIDEO_MIMES.has(file.mimetype)) {
                return cb(createBadRequest("Video must be an MP4 file"));
            }
            return cb(null, true);
        }
        return cb(createBadRequest("Unexpected upload field"));
    },
});

export const reportMediaUpload = (req, res, next) => {
    const contentType = req.headers["content-type"] || "";
    if (!contentType.includes("multipart/form-data")) {
        return next();
    }
    const handler = upload.fields([
        { name: "photos", maxCount: MAX_PHOTOS },
        { name: "video", maxCount: MAX_VIDEOS },
    ]);
    return handler(req, res, next);
};

const uploadBufferToCloudinary = (buffer, resourceType) =>
    new Promise((resolve, reject) => {
        configureCloudinary();
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: "safewatch/reports",
                resource_type: resourceType,
            },
            (err, result) => {
                if (err) return reject(err);
                resolve({
                    url: result.secure_url,
                    publicId: result.public_id,
                });
            }
        );
        stream.end(buffer);
    });

const saveBufferLocally = async (buffer, ext) => {
    await fs.mkdir(UPLOADS_DIR, { recursive: true });
    const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
    await fs.writeFile(path.join(UPLOADS_DIR, filename), buffer);
    return {
        url: `/uploads/${filename}`,
        publicId: filename,
    };
};

export const processAndStoreMedia = async (files = {}) => {
    const photos = files.photos ?? [];
    const videos = files.video ?? [];

    if (photos.length > MAX_PHOTOS) {
        throw createBadRequest(`Maximum ${MAX_PHOTOS} photos allowed`);
    }
    if (videos.length > MAX_VIDEOS) {
        throw createBadRequest(`Maximum ${MAX_VIDEOS} video allowed`);
    }

    const mediaItems = [];
    const useCloud = hasCloudinaryConfig();

    for (const photo of photos) {
        if (photo.size > MAX_PHOTO_BYTES) {
            throw createBadRequest("Each photo must be 5 MB or smaller");
        }
        const isJpg = isJpegBuffer(photo.buffer);
        const isPng = isPngBuffer(photo.buffer);
        if (!isJpg && !isPng) {
            throw createBadRequest("Invalid photo content; only genuine JPG or PNG files are accepted");
        }

        // Strip EXIF and orientation metadata before storage
        const strippedBuffer = isPng
            ? await sharp(photo.buffer).rotate().png({ compressionLevel: 8 }).toBuffer()
            : await sharp(photo.buffer).rotate().jpeg({ quality: 88 }).toBuffer();

        const stored = useCloud
            ? await uploadBufferToCloudinary(strippedBuffer, "image")
            : await saveBufferLocally(strippedBuffer, isPng ? "png" : "jpg");

        mediaItems.push({ ...stored, type: "image" });
    }

    for (const video of videos) {
        if (video.size > MAX_VIDEO_BYTES) {
            throw createBadRequest("Video must be 20 MB or smaller");
        }
        if (!isMp4Buffer(video.buffer)) {
            throw createBadRequest("Invalid video content; only MP4 files are accepted");
        }

        const stored = useCloud
            ? await uploadBufferToCloudinary(video.buffer, "video")
            : await saveBufferLocally(video.buffer, "mp4");

        mediaItems.push({ ...stored, type: "video" });
    }

    return mediaItems;
};
