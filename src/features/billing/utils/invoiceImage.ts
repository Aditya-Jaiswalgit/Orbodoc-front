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

const isStyleSheetReady = (link: HTMLLinkElement) => {
  if (!link.sheet) return false;

  try {
    // link.sheet may exist before the production CSS has finished loading.
    void link.sheet.cssRules;
    return true;
  } catch {
    return false;
  }
};

const waitForStyleSheet = (link: HTMLLinkElement) => {
  if (isStyleSheetReady(link)) return Promise.resolve();

  return new Promise<void>((resolve) => {
    const popupWindow = link.ownerDocument.defaultView;
    let pollId: number | undefined;
    let timeoutId: number | undefined;
    let settled = false;

    const finish = () => {
      if (settled) return;
      settled = true;
      link.removeEventListener("load", handleLoad);
      link.removeEventListener("error", finish);
      if (pollId !== undefined) popupWindow?.clearInterval(pollId);
      if (timeoutId !== undefined) popupWindow?.clearTimeout(timeoutId);
      resolve();
    };

    const handleLoad = () => {
      if (isStyleSheetReady(link)) finish();
    };

    link.addEventListener("load", handleLoad);
    link.addEventListener("error", finish);

    pollId = popupWindow?.setInterval(() => {
      if (isStyleSheetReady(link)) finish();
    }, 25);
    timeoutId = popupWindow?.setTimeout(finish, 4500);

    // Cover a load that completed while the listeners were being attached.
    if (isStyleSheetReady(link)) finish();
  });
};

export const printWindowWhenImagesReady = async (printWindow: Window) => {
  const images = Array.from(printWindow.document.images);
  const styleSheets = Array.from(
    printWindow.document.querySelectorAll<HTMLLinkElement>(
      'link[rel="stylesheet"]',
    ),
  );

  await Promise.race([
    Promise.all([
      ...images.map(waitForImage),
      ...styleSheets.map(waitForStyleSheet),
      printWindow.document.fonts?.ready ?? Promise.resolve(),
    ]),
    new Promise<void>((resolve) => {
      printWindow.setTimeout(resolve, 5000);
    }),
  ]);

  // Let the popup render the loaded styles before opening print preview.
  await new Promise<void>((resolve) => {
    printWindow.requestAnimationFrame(() =>
      printWindow.requestAnimationFrame(() => resolve()),
    );
  });

  printWindow.focus();
  printWindow.print();
  printWindow.close();
};
