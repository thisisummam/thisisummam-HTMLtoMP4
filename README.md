# Vanta

Convert an HTML file into an H.264 MP4 in the browser. Nothing is uploaded.

## Use

1. Open the app.
2. Drop an `.html` or `.htm` file, or load the sample animation.
3. If the page references local images, fonts, or styles, add them with **Add assets**.
4. Duration defaults to **30 seconds** (maximum **60**). Frame rate defaults to **60 FPS**.
5. Convert, preview the MP4, then download it.

Chrome and Edge are the supported browsers. When WebCodecs H.264 is available it is used (hardware first). Otherwise a single-threaded FFmpeg fallback runs in the page and is slower, without lowering resolution or frame rate.

## Local development

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```
