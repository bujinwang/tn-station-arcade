# Station Arcade

An independent Unity 6.3 training project for document and film digitization, data entry and case matching. Every work item is synthetic. The project uses the built-in rendering pipeline, C# scene construction and its own sound synthesizer. It needs no downloaded art, paid assets, backend or login.

## Start a session

1. Extract the ZIP to a writable folder. In Unity Hub, choose Add from disk and select the **StationArcade** folder containing Assets, Packages and ProjectSettings. Use a Unity 6.3 LTS editor. The project version file targets 6000.3.0f1. On a Mac with an installed 6.3 Editor, the optional Open-Station.command launcher opens the scene.
2. After import, use **Station → Open workstation** or open **Assets/Scenes/Station.unity**. The scene contains a Station object. Its script constructs the room, camera, lighting effects, equipment, surfaces and sound sources when Play starts. The editor view is intentionally empty before Play.
3. Select **Station → Validate project** to check imported assets and sample queues. Then press **Play**. Use the Game view at 16:9. The display scales to a letterboxed desktop window.
4. The first visit opens Verification with Folder 120 and one sheet already checked. Tap the gold folder, tap the QR panel or drag its tag to the code field. You can also type the displayed code and press Enter.
5. Check the remaining pages, then choose **Finish review**. A stamp drops onto the box and it leaves on the conveyor. Open Quality control to check the same folder. Approval and rework are separate actions.

## Controls

| Action | How |
| --- | --- |
| Switch workspace | Workspace name at the top or F1 |
| Switch station | Buttons along the bottom |
| Switch item | Arrow buttons, keyboard left and right, or a side folder |
| Look around | Drag the 3D view horizontally. Scroll to zoom |
| Inspect a page | Select a sheet or its page button. Select the front sheet to rotate it |
| Type a sample | Select the field and type the code or marks. Backspace edits it |
| Keyboard navigation | Tab and Shift+Tab move between controls. Enter activates the focused action. Escape returns |
| Sound | F2 or Sound on. Setup changes the volume |
| Reduced motion | F3 or Motion suspends ambient motion and shortens transitions |
| Resume later | Save & exit, then reopen the same item |
| Review local activity | Activity at the top |
| Add a sample | Intake on either digitization workspace |
| Restore the demo | Setup → Reset simulation, then confirm |

Audio starts automatically with a short entrance cue. A saved mute or zero volume keeps the workstation quiet on launch. Point at a control or clickable 3D item to hear a short rising tone. Moving over the same control or dragging stays quiet. The normal sound and volume settings apply.

Hold-to-repeat is suppressed for the confirmation keys. Entering rework or rotating a sheet clears the affected review checks. Each item earns 25 XP once per successfully completed station. The profile starts at level 4 with 620 XP.

## Redaction exercises

The three EPS scenario pages are fictional examples for Edmonton Police Service training scenarios. No agency supplied or endorsed them. Finch & Quill Law and its three sample files are fictional. The two silent body-camera clips are original 3D animations. They depict a parking area and a lobby. All names, contact details, vehicles and identifiers are invented.

Choose a file and select the highlighted fields or the matching buttons. The number keys 1 to 3 toggle the listed targets. Use Play to check the moving targets on a video. Preview the copy when all listed targets are masked. **Edit masks** returns to selection. **Reset** clears the current exercise. The session keeps selections while you switch files. Reopening the application starts the exercises again.

The exercises use predefined regions and per-frame coordinates. They do not detect or classify faces, text or objects in arbitrary media. Original samples remain available in this package. A masked video download contains the separately rendered clip with opaque pixel masks applied to every frame. The exercises support the supplied samples only. They are not designed for handling live records or making disclosure decisions.

In a station select **Redact** or press F4. Choose one of the eight case files along the bottom edge. Videos advance at 18 frames per second. Use the left or right arrow to step one second. Space plays or pauses. File export writes a separate, fully masked sample to the Masked samples folder under Application.persistentDataPath. **Copy file path** puts the location on the clipboard. Use **Back to stations** or Escape to resume work. This practice screen leaves the current queue position, XP and checks in place.

Assets/Resources/Cases contains length-prefixed JPEG frames and separate pre-rendered masked copies. Assets/Scripts/Redaction.cs holds the target coordinates and review state. The exercise names are fixed independently of the two configurable customer display labels.

## Adapt it for a community

Select **Station** in the Hierarchy with Play mode off. Change Display Name, First Customer and Second Customer in the Inspector and save the scene. Customer names are display labels for fictional accounts. Set Profile Key to a new unique string for an independent demo. Changing it leaves the previous profile in local storage. Update Product Name and Company Name under Player Settings for the installed application's title and vendor. You may replace the three sample sheet textures under Assets/Resources with original, synthetic artwork.

The participant preference hides both final quality-control stations. It only affects the training view. Samples and progress are stored locally with PlayerPrefs. Never enter real case information, scans, personal details or credentials. There is no live OCR, physical scanner, camera capture, production service or shared database.

## Workflows

| Workspace | Stations |
| --- | --- |
| Document digitization | Cover, Preparation, Scanning, Verification, Quality control |
| Film digitization | Receiving, Preparation, Scanning, Processing, Quality control |
| Data entry | Upload, Enter marks |
| Body cam | Import, Cases, Statistics |

## Build and test

Install the appropriate target support through Unity Hub. Choose **Station → Build** for macOS, Linux x64 or Web. Output goes under Builds. For Web, serve the entire Web folder over HTTP. The separate browser companion uses its own rendering engine and progress store.

These command-line examples expect UNITY to point to the installed Unity executable. Close any open instance of this project before using batch mode.

```sh
"$UNITY" -batchmode -quit -projectPath "$PWD" -executeMethod StationBuild.Validate -logFile -
"$UNITY" -batchmode -quit -projectPath "$PWD" -buildTarget StandaloneLinux64 -executeMethod StationBuild.Linux -logFile -
"$UNITY" -batchmode -quit -projectPath "$PWD" -buildTarget StandaloneOSX -executeMethod StationBuild.Mac -logFile -
"$UNITY" -batchmode -quit -projectPath "$PWD" -buildTarget WebGL -executeMethod StationBuild.Web -logFile -
```

For the engine-independent checks, run **bash Checks~/run.sh** from the project root with Mono and mcs installed. They exercise all 15 stations, QR validation, page rotation and review, cancellation, XP, rework, local preferences, filter choices, sounds, layout bounds and mesh integrity.

The source package was checked using Mono and the C# parser. The Unity Editor was unavailable on the preparation machine. Editor import, shader compilation, real-device performance, interaction and player builds still require a Unity run. The companion video was rendered offscreen from the C# poses, meshes, interface commands, generated tags and audio. Font metrics, lighting and small control details can differ in Unity.

## Source map

- StationPlayer.cs connects the simulation to Unity camera controls, meshes, colliders, input, IMGUI, audio and local storage.
- Workshop.cs and Solids.cs define the 3D scene, parametric surfaces and transitions.
- ConsoleFace.cs handles interface layout, hit targets and controls.
- StationFlow.cs handles station rules, queues and local progression.
- TagCode.cs encodes the ASCII sample IDs in QR version 2-L.
- SoundBank.cs generates the audio cues.
- Finish.shader handles rim lighting, material response, haze and texture shading.
- StationBuild.cs provides import checks and build menus.
