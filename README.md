# iOS IPA 2.0 Update Converter

A GitHub Pages-ready, browser-based IPA metadata editor. It accepts an `.ipa`, finds `Payload/<AppName>.app/Info.plist`, changes `CFBundleShortVersionString` to the requested version (default `2.0`), optionally changes `CFBundleVersion`, and downloads a repackaged `.ipa`.

## Run locally

Open `index.html` through a local web server (ES modules and CDN imports may not work from `file://`):

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## GitHub Pages

1. Create a GitHub repository and upload the project files.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select `main` and `/ (root)`, then save.
5. Open the published Pages URL.

## GitHub Codespaces

Open the repository in Codespaces. In the terminal run:

```bash
python3 -m http.server 8000
```

Use the forwarded port 8000 preview.

## What it changes

- `CFBundleShortVersionString` — app version (default `2.0`)
- `CFBundleVersion` — build number (optional; left unchanged if blank)

## Important limitations

- This lightweight browser build supports **XML-format** `Info.plist` only. Binary-format property lists are detected and rejected.
- It edits metadata only. It does not upgrade source code, frameworks, assets, deployment target, or the app executable.
- Repacking changes the IPA contents and invalidates the original code signature. The resulting IPA is **not install-ready**. To create a valid distributable update, rebuild the app from its source project and sign it with an authorized Apple Developer signing identity and provisioning profile.
- File processing is performed locally in the browser. JSZip and plist are loaded from esm.sh, so an internet connection is needed.

## Project structure

```text
.
├── index.html
├── styles.css
├── app.js
├── README.md
├── LICENSE
├── .gitignore
└── .devcontainer/
    └── devcontainer.json
```

## License

MIT. See `LICENSE`.
