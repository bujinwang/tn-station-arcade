# Audisium Arcade · 3D Practice

A self-contained, English-language training simulation of Technology North's digitization operator workflows, built as a standalone 3D web prototype. All work items, schedules, scan results, cases and scores are synthetic. No account, network connection, scanner, printer or production API is required. Keep real records out of the simulator.

## Interactive stations

All 18 simulated stations, including all steps in each station, use a full-screen 3D scene and a layered control panel. The activity stays on the same stage through selection, work, rework and completion. The 3D equipment and miniature objects use Three.js. The control faces use high-resolution Canvas 2D graphics with perspective, native buttons and a keyboard input. Small objects use cached poses rasterized from the 3D meshes. This keeps the number of WebGL contexts low. Schedule, Progress, Profile, Controls, Settings, workspace selection and intake use the same interaction model.

- Drag a model horizontally or use its rotation controls. With the model focused, use Left, Right and Home. Double-click also resets the view.
- When the sample code screen is open, tap the model to simulate a QR scan. In the Scanning task, tap the scanner or projector to start capture. Sending the item onward requires the separate confirmation button.
- Checklists move folder tabs and light up the edge of the dock. Scanning drives the feed and light beam. Page review turns the document. Data entry highlights the keypad. Each completed step shows the XP reward.
- Sound and motion controls are available in the top bar during tasks. Reduce motion stops ambient movement, panel tilt, page motion and particle effects. Direct manipulation, text status and keyboard navigation remain available.
- Browsers without WebGL 2 use the same Three.js geometry rendered on the CPU. In this mode the equipment is redrawn when its state or angle changes. Continuous motion is limited to the surrounding display and guide.

## Try a shift

Open `Audisium-Arcade.html` in a recent desktop browser. A fresh standalone session opens **Verification** with Folder 120 saved after the first of three pages. Enter through the map with `?map` to start with the standard sample queues. After the first visit the map restores your station when storage is available. This build keeps its sample progress separate from earlier versions.

1. Use the arrows on a selector or focus its center and use the arrow keys. Choose its center to see the whole queue. Escape dismisses the choices. A padlock means that only one item matches.
2. Drag the QR tag onto the reader, tap the tag, or type the matching code and press Enter. The scan button and 3D equipment also work. Leaving the station or changing the selection cancels a pending scan.
3. Resume the saved folder at Page 2. Use the page keys to inspect other sheets. Confirm each remaining page, then finish review. The simulator never auto-approves a folder.
4. Open Quality Control from the result or choose its shield in the station shortcuts during setup. Each customer has a separate queue. North Archive starts with three items, including Folder 140 under ORD-480. Changing the customer or order updates the matching work items and QR tag.
5. Use the map to open Scanning, choose a sample format and start capture. Inspect the simulated result, send it to Verification, then approve the work in Quality Control or send it back for rework.

- Select another station with a click, the left and right arrow keys, or its number. Press Enter or select the active station again to open it.
- Change workspace with the title in the upper left. The schedule opens a station on the map.
- Use Progress for active queues, history, error reports and intake. A step earns 25 XP on its first successful completion per item. Rework never duplicates points. The sample profile starts at Level 4 with 620 XP.
- Press M to toggle sound, L for the list view, ? for controls, or Escape to close a dialog. Settings offers volume, reduced motion, participant view and simulation reset.
- Sound starts after an input gesture. Progress and preferences use browser local storage when available. Storage restrictions on local files can make progress session-only. The browser profile is the unit of storage. Avoid sharing it between trainees if their scores need to remain separate.

## Workspace coverage

| Workspace | Simulated stations |
| --- | --- |
| Document Digitization | Cover, preparation, rapid or large-format scanning, verification, quality control |
| Film Digitization | Receiving, preparation, microfilm or microfiche scanning, processing, quality control |
| QA Testing | Claim a test script, check a result, close a test run |
| Data Entry | Validate sample exam metadata and enter marks |
| Body Cam | Import synthetic metadata, match cases, check statistics |

This prototype models selected operator interactions and handoffs. It does not process actual documents, perform OCR, import external files, manage real permissions or reproduce every administrative page. Participant view hides both Quality Control stations for practice. The production application has additional checks for module assignments, role exceptions and network access.


## Project layout

The prototype uses only synthetic records. The static entry point is `dist/index.html`. The selector models, QR tag and control skins are in `cartridges.js`. Keyboard interaction, drag and drop, and the equipment shortcuts are in `deck.js`. The MIT-licensed QR encoder by Kazuhiko Arase is bundled from the QRCode component of qrcode-terminal 0.12.0. `bay-models.js` defines the equipment, control responses and helper scenes. `bay.js` handles the 3D camera, animation, rotation and projected lights. The Three.js 0.180.0 engine, rounded geometry helper and Lucide icons are vendored with licenses in `dist/vendor/`. There are no runtime downloads. `models.js` builds station geometry. `world.js` handles lighting, layout and movement. `software.js` projects the same geometry when WebGL 2 is unavailable. `sky.js` draws the space background. `app.js` handles the interface and work steps. `data.js` holds the route mapping, initial queues and record transitions. `sound.js` generates Web Audio cues.

Run the static source from the project root with `python3 -m http.server 8080 --bind 127.0.0.1 --directory dist`, then open [the local site](http://127.0.0.1:8080). To regenerate the offline file, use Node.js 22 or later and esbuild 0.25.12 on PATH, then run `node standalone.mjs`. The optional ESBUILD environment variable selects another esbuild binary. Replace `public/audisium-3d.html` in an integrated checkout with the rebuilt HTML when making changes.

## Checks

Run `node --test` for queue transitions, repeat XP, participant restrictions, layout bounds, geometry and sound scheduling. The audio test uses a stand-in for AudioContext. To run the optional workflow smoke test, install the development dependencies with `npm install`, run `npm run standalone`, then `npm run smoke`. The smoke test executes this project's local HTML build in a simulated DOM using LinkeDOM and a software canvas. It exercises customer and order filters, keyboard controls, switching during a scan, drag and drop, saved progress, all five modules and rework. Browser graphics performance and speaker output still need a device check.
