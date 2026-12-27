import * as ImagePicker from "expo-image-picker";

export function abrirGaleria(options?: ImagePicker.ImagePickerOptions): Promise<ImagePicker.ImagePickerResult> {
  return ImagePicker.launchImageLibraryAsync(options);
}
