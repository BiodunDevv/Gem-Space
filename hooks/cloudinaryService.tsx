import * as ImageManipulator from "expo-image-manipulator";
import * as FileSystem from "expo-file-system";
import { Platform } from "react-native";

// Constants
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const SUPPORTED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/heic",
  "image/heif",
];
const CLOUDINARY_CLOUD_NAME =
  process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "your-cloud-name";
const CLOUDINARY_UPLOAD_PRESET =
  process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || "your-preset";

/**
 * Validate file before upload
 */
export const validateImage = async (fileUri: string): Promise<boolean> => {
  try {
    const fileInfo = await FileSystem.getInfoAsync(fileUri);

    // Check file size
    if (!fileInfo.exists || fileInfo.size > MAX_FILE_SIZE) {
      console.log("File too large or does not exist", fileInfo);
      return false;
    }

    // Determine file type based on extension
    const extension = fileUri.split(".").pop()?.toLowerCase() || "";
    const isValidExtension = ["jpg", "jpeg", "png", "heic", "heif"].includes(
      extension
    );

    return isValidExtension;
  } catch (error) {
    console.error("Error validating image:", error);
    return false;
  }
};

/**
 * Process image to ensure compatibility
 */
export const processImageForUpload = async (
  imageUri: string
): Promise<string> => {
  try {
    // Check if we need to convert HEIC/HEIF (common on iOS)
    const extension = imageUri.split(".").pop()?.toLowerCase() || "";
    if (["heic", "heif"].includes(extension)) {
      console.log("Converting HEIC/HEIF image to JPEG");
      const processedImage = await ImageManipulator.manipulateAsync(
        imageUri,
        [{ resize: { width: 1200 } }], // Resize to reasonable dimensions
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
      );
      return processedImage.uri;
    }

    // If image is already in compatible format, optimize it
    const processedImage = await ImageManipulator.manipulateAsync(
      imageUri,
      [], // No transformations
      { compress: 0.8 } // Slightly compress to reduce size
    );

    return processedImage.uri;
  } catch (error) {
    console.error("Error processing image:", error);
    return imageUri; // Return original if processing fails
  }
};

/**
 * Transform URI from Expo/RN format to actual file path for FormData
 */
export const getFormDataFileObject = async (
  uri: string,
  promptText: string
): Promise<Record<string, any>> => {
  // Process the image to ensure compatibility
  const processedUri = await processImageForUpload(uri);

  // Extract filename from URI
  const uriParts = processedUri.split("/");
  const fileName = uriParts[uriParts.length - 1];

  // Determine mime type based on extension
  const extension = fileName.split(".").pop()?.toLowerCase() || "";
  const mimeType = extension === "png" ? "image/png" : "image/jpeg";

  // Return object structure depends on platform
  if (Platform.OS === "android") {
    return {
      image: {
        uri: processedUri,
        name: fileName,
        type: mimeType,
      },
      prompt: promptText,
    };
  } else {
    // iOS requires slightly different approach
    return {
      image: {
        uri: processedUri.replace("file://", ""),
        name: fileName,
        type: mimeType,
      },
      prompt: promptText,
    };
  }
};

/**
 * Upload image to Cloudinary
 */
export const uploadToCloudinary = async (fileUri: string): Promise<string> => {
  try {
    if (!(await validateImage(fileUri))) {
      throw new Error("Invalid file. Please upload a valid image under 10MB.");
    }

    // Process image for upload compatibility
    const processedUri = await processImageForUpload(fileUri);

    // Create FormData
    const formData = new FormData();

    // Extract filename from URI
    const uriParts = processedUri.split("/");
    const fileName = uriParts[uriParts.length - 1];

    // Add file to FormData with proper structure based on platform
    if (Platform.OS === "android") {
      formData.append("file", {
        uri: processedUri,
        name: fileName,
        type: "image/jpeg",
      } as any);
    } else {
      formData.append("file", {
        uri: processedUri.replace("file://", ""),
        name: fileName,
        type: "image/jpeg",
      } as any);
    }

    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

    // Upload to Cloudinary
    const uploadUrl = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`;
    console.log(`Uploading to Cloudinary: ${uploadUrl}`);

    const response = await fetch(uploadUrl, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Cloudinary upload failed:", errorText);
      throw new Error(`Upload failed with status: ${response.status}`);
    }

    const data = await response.json();
    console.log("Image uploaded successfully:", data.secure_url);
    return data.secure_url;
  } catch (error) {
    console.error("Error in uploadToCloudinary:", error);
    throw error;
  }
};
