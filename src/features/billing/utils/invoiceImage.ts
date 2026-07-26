export const blobToDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () =>
      reject(reader.error || new Error("Failed to read invoice image"));
    reader.readAsDataURL(blob);
  });

const waitForImage = (image: HTMLImageElement) => {
  if (image.complete) return Promise.resolve();

  return new Promise<void>((resolve) => {
    image.addEventListener("load", () => resolve(), { once: true });
    image.addEventListener("error", () => resolve(), { once: true });
  });
};

export const printWindowWhenImagesReady = async (printWindow: Window) => {
  const images = Array.from(printWindow.document.images);
  await Promise.race([
    Promise.all(images.map(waitForImage)),
    new Promise<void>((resolve) => {
      printWindow.setTimeout(resolve, 3000);
    }),
  ]);

  printWindow.focus();
  printWindow.print();
  printWindow.close();
};
