import { v2 as cloudinary } from "cloudinary";
import { config } from "./env.js";

if (config.cloudinary.configured) {
  cloudinary.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret,
    secure: true,
  });
}

export { cloudinary };
export const isCloudinaryConfigured = config.cloudinary.configured;
