# Origin Reader

An Android reader that shows a few words at a time, with complete pictures, code blocks, and equations between the words. Tap the **right half** of the reading screen for the next step. Tap the **left half** to go back. No scrolling is needed in the reader.

Version **4.0.2** makes the title of the open reading available to Track for Android. If Track is paired and activity sharing is on, the title appears publicly in the phone card on the Overview. Close the reading or pause Track sharing to clear it.

Version **4.0.1** hides the bottom reading details by default. Tap the up chevron to show the current step / total steps, PDF page number (when available), and percentage. Tap the down chevron to hide them again. Details start hidden each time you open a reading. Image, code, and equation viewers remain available while details are hidden.

Version **4.0.0** distinguishes prose from code and math. Code stays together with its line breaks and indentation. Each equation has its own screen, rendered with offline math fonts. Use **View code** or **View equation** for a full-screen viewer: pinch or use the zoom slider to enlarge, drag to pan, and tap **Fit** to see the whole block again. Close the viewer to continue tapping through the reading. Text still follows the chosen word limit; code, equations, and images each count as one step.

Download [Origin Reader 4.0.2](https://github.com/SudoCold/PhoneReaderAPK/releases/tag/v4.0.2) for Android 7.0+ with an updated Android System WebView. Install it over 4.0.1 to keep your local library and saved positions. Versions signed with the older key require a fresh installation. Keep your original documents before uninstalling one of those versions. The package ID is `com.origin.reader`. The original version 1 uses a separate package and library.

The default is **6 words per tap**, adjustable from 1 to 12. Text fits the available screen, using your chosen text size as its maximum. Only one text chunk, image, code block, or equation is visible at a time. For example:

1. `the quick brown fox jumps over`
2. `the lazy dog`
3. The image

Images are separate steps and never count toward the word limit. Partial text chunks finish before an image; text after the image starts a new chunk. Images stay on screen until you tap. The image viewer provides zoom and scrolling for a closer look.

The app includes a local library, saved positions, search, reading filters, paper/evening themes, and serif/sans fonts. Reading advances only when you tap or use the keyboard arrows. Documents, pictures, fonts, and PDF support are stored locally. There is no account or server.

Supported imports: PDF, TXT, Markdown, HTML, PNG, JPEG, WebP, GIF, AVIF, and BMP. Paste text and insert images at the cursor, or paste an image from your clipboard. For Markdown/HTML referencing local images, select the document and its image files together. HTTPS images are downloaded during import when their host permits it, then stored offline. Images are saved as still frames. Each source file must be under 100 MB.

For pasted text, Markdown, and TXT, use fenced code blocks (triple backticks or tildes), indented Markdown code, or inline backticks. Code is displayed literally, including any math delimiters inside it. Use `$…$`, `$$…$$`, `\(…\)`, or `\[…\]` around LaTeX equations. Fenced blocks labelled `math`, `latex`, or `tex` also become equation steps. Adjacent marked equations remain separate. A multiline aligned equation remains one complete step. Unsupported LaTeX shows its source instead of disappearing.

HTML imports recognize `<pre>`, `<code>`, native MathML, and `math/tex` scripts, plus delimited LaTeX. Imported code is never executed. MathML is rebuilt from presentation elements; math rendering has no network dependency.

Re-import documents added with an older version to recognize their code and equations: previous imports already flattened that formatting, and the original source was not retained. Existing library entries and saved positions continue to work.

PDF image placement uses visual coordinates for an approximate top-to-bottom, left-to-right sequence. Recognizable monospaced code blocks and simple isolated equation lines are preserved as visual crops with their own zoomable steps. PDF recognition is conservative and approximate: unmarked code, complex fractions, multiline formulas, columns, and overlapping text/figures can need Markdown/HTML sources for reliable separation. Pages without selectable text are shown as whole-page images; OCR is not included.

## Development

The original repository contained the compiled APK and no application source. This recreation uses React, TypeScript, Vite, and Capacitor. The original APK is preserved at the repository root.

Use Node.js 24+, JDK 21, and Android SDK Platform 36 with Build Tools 35 or newer.

```powershell
npm ci
npm run dev
npm test
npm run build
npm run test:e2e
```

Browser tests use Chrome on Windows (override with `CHROME_PATH`), or Playwright Chromium on other platforms. They cover actual left/right taps, keyboard navigation, the exact six-word example, saved position, image attachments and zoom, whole code blocks, individual equations, pinch zoom and panning, HTML/TXT/MathML imports, offline math fonts, PDF text/image/code/equation order, manual-only advancement, compatibility with version 2 preferences, and phone/tablet/landscape layouts.

To build the Android APK with an existing SDK:

```powershell
$env:JAVA_HOME = 'C:\path\to\jdk-21'
$env:ANDROID_HOME = 'C:\path\to\Android\Sdk'
npm run android:build
```

The Windows build script copies the result to `releases/Origin-Reader-<version>.apk`. It keeps Gradle caches and Android user files in the ignored `.tools` directory. Keep the same signing keystore for future updates. For Play Store distribution, configure a private release signing key in Android Studio.

For a machine without a JDK or SDK, `node scripts/setup-android.mjs` downloads JDK 21 and Android command-line tools into `.tools` without changing system configuration. Install `platforms;android-36` and `build-tools;35.0.0` using the SDK Manager at `.tools/android-sdk/cmdline-tools/legacy/cmdline-tools/bin/sdkmanager.bat`, then run the Android build. The build script reads `.tools/android-env.json` automatically when present.

The UI uses the ui-ux-pro-max skill’s editorial/minimal direction, adapted to warm paper, forest green, locally bundled Source Serif 4 and Inter, 48 px tap controls, visible keyboard focus, device safe areas, and reduced motion.
