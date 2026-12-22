import { z } from "zod";

const jpeg = z.string().max(56_000).refine((value) => {
  const prefix = "data:image/jpeg;base64,";
  if (!value.startsWith(prefix) || value.length > 56_000) return false;
  const data = value.slice(prefix.length);
  const image = Buffer.from(data, "base64");
  return image.length > 32 && image.toString("base64") === data &&
    image.readUInt16BE(0) === 0xffd8 && image[2] === 0xff &&
    image.readUInt16BE(image.length - 2) === 0xffd9;
}, "Choose a valid JPEG photo.");

export const preferencesSchema = z.strictObject({
  photo: jpeg.nullable().optional(),
  hideContactDetails: z.boolean().optional(),
  reduceMotion: z.boolean().optional(),
}).refine((data) => Object.keys(data).length > 0, "Choose a setting to update.");

export const pauseSchema = z.strictObject({
  days: z.union([z.literal(1), z.literal(7), z.literal(30), z.literal(90)]),
  confirm: z.literal(true),
});
