import JSZip from "https://esm.sh/jszip@3.10.1";
import plist from "https://esm.sh/plist@3.1.0";

const fileInput = document.querySelector("#ipaFile");
const dropzone = document.querySelector("#dropzone");
const convertBtn = document.querySelector("#convertBtn");
const versionInput = document.querySelector("#version");
const buildInput = document.querySelector("#build");
const statusEl = document.querySelector("#status");
const fileInfo = document.querySelector("#fileInfo");
const downloadLink = document.querySelector("#download");

let selectedFile = null;
let outputUrl = null;

function status(message, type = "") {
  statusEl.textContent = message;
  statusEl.className = `status ${type}`;
}
function clearDownload() {
  if (outputUrl) URL.revokeObjectURL(outputUrl);
  outputUrl = null;
  downloadLink.classList.add("hidden");
  downloadLink.removeAttribute("href");
}
function selectFile(file) {
  if (!file) return;
  clearDownload();
  if (!file.name.toLowerCase().endsWith(".ipa")) {
    selectedFile = null;
    convertBtn.disabled = true;
    fileInfo.classList.add("hidden");
    status("Please choose a file with the .ipa extension.", "error");
    return;
  }
  selectedFile = file;
  convertBtn.disabled = false;
  fileInfo.textContent = `${file.name} · ${(file.size / 1024 / 1024).toFixed(2)} MB`;
  fileInfo.classList.remove("hidden");
  status("IPA selected. Choose the version and start the update.");
}
fileInput.addEventListener("change", () => selectFile(fileInput.files?.[0]));
for (const eventName of ["dragenter", "dragover"]) {
  dropzone.addEventListener(eventName, event => {
    event.preventDefault(); dropzone.classList.add("drag");
  });
}
for (const eventName of ["dragleave", "drop"]) {
  dropzone.addEventListener(eventName, event => {
    event.preventDefault(); dropzone.classList.remove("drag");
  });
}
dropzone.addEventListener("drop", event => selectFile(event.dataTransfer?.files?.[0]));

convertBtn.addEventListener("click", async () => {
  if (!selectedFile) return;
  const newVersion = versionInput.value.trim();
  const newBuild = buildInput.value.trim();
  if (!newVersion) return status("Enter a version number, such as 2.0.", "error");
  if (/[\\/\0]/.test(newVersion) || /[\\/\0]/.test(newBuild)) {
    return status("Version and build values contain an invalid character.", "error");
  }

  convertBtn.disabled = true;
  clearDownload();
  status("Reading IPA archive…");
  try {
    const zip = await JSZip.loadAsync(selectedFile);
    const plistPaths = Object.keys(zip.files).filter(path =>
      /^Payload\/[^/]+\.app\/Info\.plist$/i.test(path) && !zip.files[path].dir
    );
    if (plistPaths.length === 0) {
      throw new Error("No Payload/<AppName>.app/Info.plist was found in this IPA.");
    }
    if (plistPaths.length > 1) {
      throw new Error("Multiple app Info.plist files were found. This tool expects one main app.");
    }

    const plistPath = plistPaths[0];
    const plistFile = zip.file(plistPath);
    const raw = await plistFile.async("uint8array");
    const header = new TextDecoder("ascii").decode(raw.slice(0, 8));
    if (header.startsWith("bplist")) {
      throw new Error("This IPA uses a binary Info.plist. This browser edition currently supports XML-format Info.plist files only.");
    }

    const xml = new TextDecoder("utf-8").decode(raw);
    const info = plist.parse(xml);
    if (!info || typeof info !== "object") throw new Error("Info.plist could not be parsed.");
    const oldVersion = info.CFBundleShortVersionString ?? "(not set)";
    const oldBuild = info.CFBundleVersion ?? "(not set)";
    info.CFBundleShortVersionString = newVersion;
    if (newBuild) info.CFBundleVersion = newBuild;

    zip.file(plistPath, plist.build(info));
    status(`Updating ${info.CFBundleDisplayName || info.CFBundleName || "app"}: version ${oldVersion} → ${newVersion}; build ${oldBuild}${newBuild ? ` → ${newBuild}` : " unchanged"}. Repackaging…`);

    const blob = await zip.generateAsync({
      type: "blob",
      mimeType: "application/octet-stream",
      compression: "DEFLATE",
      compressionOptions: { level: 6 }
    });
    outputUrl = URL.createObjectURL(blob);
    const baseName = selectedFile.name.replace(/\.ipa$/i, "");
    downloadLink.href = outputUrl;
    downloadLink.download = `${baseName}-v${newVersion}.ipa`;
    downloadLink.classList.remove("hidden");
    status("IPA archive repackaged. Remember: the modified archive is not signed and will not install as-is.", "success");
  } catch (error) {
    console.error(error);
    status(error?.message || "Could not process this IPA file.", "error");
  } finally {
    convertBtn.disabled = !selectedFile;
  }
});

window.addEventListener("beforeunload", clearDownload);
