import { describe, expect, it } from "vitest";
import { matchStyle, mediaKind, videoType } from "@/lib/bulk-media";

const keys = new Set(["CLBR-0423A", "CHNK-0108A", "BALI-0206 B", "R-101", "R-101-2"]);

describe("matching a file to its style", () => {
  it("matches the plain model number, in any letter case", () => {
    expect(matchStyle("CLBR-0423A.mp4", keys)).toBe("CLBR-0423A");
    expect(matchStyle("chnk-0108a.JPG", keys)).toBe("CHNK-0108A");
    expect(matchStyle("BALI-0206  B.jpeg", keys)).toBe("BALI-0206 B");
  });
  it("ignores a number added for a second photo", () => {
    expect(matchStyle("CLBR-0423A (2).jpg", keys)).toBe("CLBR-0423A");
    expect(matchStyle("CLBR-0423A_3.jpg", keys)).toBe("CLBR-0423A");
    expect(matchStyle("CLBR-0423A 4.png", keys)).toBe("CLBR-0423A");
    expect(matchStyle("CLBR-0423A copy.jpg", keys)).toBe("CLBR-0423A");
    expect(matchStyle("CLBR-0423A-2.jpg", keys)).toBe("CLBR-0423A");
  });
  it("prefers a style whose number really ends in -2", () => {
    expect(matchStyle("R-101-2.jpg", keys)).toBe("R-101-2");
    expect(matchStyle("R-101-3.jpg", keys)).toBe("R-101");
  });
  it("gives nothing when no style matches", () => {
    expect(matchStyle("IMG_4821.jpg", keys)).toBeNull();
    expect(matchStyle(".jpg", keys)).toBeNull();
  });
});

describe("file kinds", () => {
  it("tells photos from videos, even without a type", () => {
    expect(mediaKind("a.mp4", "video/mp4")).toBe("video");
    expect(mediaKind("a.MOV", "")).toBe("video");
    expect(mediaKind("a.jpg", "image/jpeg")).toBe("photo");
    expect(mediaKind("a.heic", "")).toBe("photo");
    expect(mediaKind("a.pdf", "application/pdf")).toBeNull();
    expect(videoType("a.MOV", "")).toBe("video/quicktime");
    expect(videoType("a.avi", "")).toBeNull();
  });
});
