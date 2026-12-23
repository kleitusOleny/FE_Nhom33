import { describe, it, expect } from "vitest";
import { isPreviewableUrl } from "./linkPreviewService";

describe("isPreviewableUrl", () => {
    describe("image extensions", () => {
        it("returns false for .jpg", () => {
            expect(isPreviewableUrl("https://example.com/image.jpg")).toBe(false);
        });
        it("returns false for .jpeg", () => {
            expect(isPreviewableUrl("https://example.com/image.jpeg")).toBe(false);
        });
        it("returns false for .png", () => {
            expect(isPreviewableUrl("https://example.com/image.png")).toBe(false);
        });
        it("returns false for .gif", () => {
            expect(isPreviewableUrl("https://example.com/image.gif")).toBe(false);
        });
        it("returns false for .webp", () => {
            expect(isPreviewableUrl("https://example.com/image.webp")).toBe(false);
        });
        it("returns false for .avif", () => {
            expect(isPreviewableUrl("https://example.com/image.avif")).toBe(false);
        });
        it("returns false for .svg", () => {
            expect(isPreviewableUrl("https://example.com/image.svg")).toBe(false);
        });
        it("returns false for .bmp", () => {
            expect(isPreviewableUrl("https://example.com/image.bmp")).toBe(false);
        });
        it("returns false for .ico", () => {
            expect(isPreviewableUrl("https://example.com/favicon.ico")).toBe(false);
        });
        it("returns false for uppercase extensions", () => {
            expect(isPreviewableUrl("https://example.com/image.JPG")).toBe(false);
            expect(isPreviewableUrl("https://example.com/image.PNG")).toBe(false);
        });
        it("returns false with query params", () => {
            expect(isPreviewableUrl("https://example.com/image.jpg?width=100")).toBe(false);
        });
        it("returns false with fragment", () => {
            expect(isPreviewableUrl("https://example.com/image.png#section")).toBe(false);
        });
    });

    describe("video extensions", () => {
        it("returns false for .mp4", () => {
            expect(isPreviewableUrl("https://example.com/video.mp4")).toBe(false);
        });
        it("returns false for .webm", () => {
            expect(isPreviewableUrl("https://example.com/video.webm")).toBe(false);
        });
        it("returns false for .mov", () => {
            expect(isPreviewableUrl("https://example.com/video.mov")).toBe(false);
        });
        it("returns false for .m4v", () => {
            expect(isPreviewableUrl("https://example.com/video.m4v")).toBe(false);
        });
    });

    describe("audio extensions", () => {
        it("returns false for .mp3", () => {
            expect(isPreviewableUrl("https://example.com/audio.mp3")).toBe(false);
        });
        it("returns false for .wav", () => {
            expect(isPreviewableUrl("https://example.com/audio.wav")).toBe(false);
        });
        it("returns false for .ogg", () => {
            expect(isPreviewableUrl("https://example.com/audio.ogg")).toBe(false);
        });
        it("returns false for .m4a", () => {
            expect(isPreviewableUrl("https://example.com/audio.m4a")).toBe(false);
        });
    });

    describe("document extensions", () => {
        it("returns false for .pdf", () => {
            expect(isPreviewableUrl("https://example.com/doc.pdf")).toBe(false);
        });
        it("returns false for .zip", () => {
            expect(isPreviewableUrl("https://example.com/archive.zip")).toBe(false);
        });
        it("returns false for .rar", () => {
            expect(isPreviewableUrl("https://example.com/archive.rar")).toBe(false);
        });
        it("returns false for .7z", () => {
            expect(isPreviewableUrl("https://example.com/archive.7z")).toBe(false);
        });
        it("returns false for .doc/.docx", () => {
            expect(isPreviewableUrl("https://example.com/doc.doc")).toBe(false);
            expect(isPreviewableUrl("https://example.com/doc.docx")).toBe(false);
        });
        it("returns false for .xls/.xlsx", () => {
            expect(isPreviewableUrl("https://example.com/sheet.xls")).toBe(false);
            expect(isPreviewableUrl("https://example.com/sheet.xlsx")).toBe(false);
        });
        it("returns false for .ppt/.pptx", () => {
            expect(isPreviewableUrl("https://example.com/slide.ppt")).toBe(false);
            expect(isPreviewableUrl("https://example.com/slide.pptx")).toBe(false);
        });
        it("returns false for .csv", () => {
            expect(isPreviewableUrl("https://example.com/data.csv")).toBe(false);
        });
        it("returns false for .txt", () => {
            expect(isPreviewableUrl("https://example.com/readme.txt")).toBe(false);
        });
    });

    describe("attachment CDN hosts", () => {
        it("returns false for res.cloudinary.com", () => {
            expect(isPreviewableUrl("https://res.cloudinary.com/demo/image/upload/sample.jpg")).toBe(false);
        });
        it("returns false for cloudinary.com", () => {
            expect(isPreviewableUrl("https://cloudinary.com/demo/image.jpg")).toBe(false);
        });
        it("returns false even without media extension on CDN host", () => {
            expect(isPreviewableUrl("https://res.cloudinary.com/demo/raw/upload/file")).toBe(false);
        });
    });

    describe("known non-previewable hosts", () => {
        it("returns false for api.microlink.io", () => {
            expect(isPreviewableUrl("https://api.microlink.io/?url=https://example.com")).toBe(false);
        });
    });

    describe("previewable URLs (should return true)", () => {
        it("returns true for regular article URL", () => {
            expect(isPreviewableUrl("https://example.com/article")).toBe(true);
        });
        it("returns true for YouTube URL", () => {
            expect(isPreviewableUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe(true);
        });
        it("returns true for GitHub URL", () => {
            expect(isPreviewableUrl("https://github.com/user/repo")).toBe(true);
        });
        it("returns true for URL with path but no extension", () => {
            expect(isPreviewableUrl("https://example.com/path/to/page")).toBe(true);
        });
        it("returns true for URL with query params but no file extension", () => {
            expect(isPreviewableUrl("https://example.com/page?param=value")).toBe(true);
        });
        it("returns true for subdomain URLs", () => {
            expect(isPreviewableUrl("https://blog.example.com/post")).toBe(true);
        });
    });

    describe("invalid URLs", () => {
        it("returns false for invalid URL string", () => {
            expect(isPreviewableUrl("not-a-url")).toBe(false);
        });
        it("returns false for empty string", () => {
            expect(isPreviewableUrl("")).toBe(false);
        });
        it("returns false for ftp protocol", () => {
            expect(isPreviewableUrl("ftp://example.com/file.txt")).toBe(false);
        });
    });
});