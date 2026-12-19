// In Quick view the browser's own file chooser picks the photo.
import * as picker from "expo-image-picker";

export const photos: typeof picker | null = picker;
