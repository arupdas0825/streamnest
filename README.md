# StreamNest

StreamNest plays video files from your device in a browser. Watch in the standard player or choose a seat in a 3D auditorium. In cinema mode, moving from the front row to the back changes how much of your view the screen fills. Moving sideways changes the angle you see it from.

![StreamNest homepage with the file picker, cinema preview and audio and subtitle settings](docs/images/homepage.webp)

## Watch a film

1. Choose **Open video files** or drag a film onto **Drop your media here**. To watch a series, select several episodes together. Include a matching subtitle file in the same selection.
2. Choose **Play normally** for the standard player or **Enter Cinema Experience** to set up a room.
3. In cinema mode, choose an auditorium and a seat. Switch from **3D seating map** to **Seat view** to check the sightline, then select **Enter Theatre**.

You can also start with **Explore cinema** on the homepage. It lets you try seats and save a setup before opening a video.

## Inside the auditorium

![Screening room with G12 selected on the seating plan and a 3D overview beside it](docs/images/screening-room.webp)

The seat preview reports the eye-to-screen distance, horizontal and vertical viewing angles, and the angle occupied by the screen. To compare positions, select **G12** in Standard Cinema, choose **Pin this view to compare**, then try **M12** near the front. Both readouts use the dimensions of the simulated room.

Seven presets cover Standard, IMAX-inspired, Premium, UltraWide, Private, Dolby-inspired and Classic rooms. The names describe visual simulations. Under **Screen & ambience**, you can adjust screen size and curvature, row spacing, seat finish, lighting and room tone.

![View from seat G12 with a local projection test clip playing on the auditorium screen](docs/images/auditorium.webp)

**Look around** lets you drag the view while the film plays. **Face screen / skip entry** returns the camera to the screen. The auditorium uses the player's video element as a Three.js texture, so seeking, pausing and changing episodes all act on the same playback timeline. If WebGL is unavailable, the film can still play in the standard view.

## Files and player controls

- **Video and audio.** StreamNest opens local MP4, WebM and MKV files. Playback depends on the codecs your browser can decode. For a separate soundtrack, use **Settings → Audio → Load External Audio**.
- **Subtitles.** Give an SRT file the same base name as its video, for example `Film.mkv` and `Film.srt`. Adjust text size, colour, background opacity and bottom offset under **Subtitle settings**. The picker also accepts VTT files, but the current parser expects numbered SRT-style cues.
- **Episodes and progress.** Open multiple episodes to use the playlist and next-episode controls. StreamNest saves playback progress in browser storage so you can resume when you reopen the same file. Your media stays on your device.

| Keyboard shortcut | Action |
| --- | --- |
| Space or K | Play or pause |
| Left or right arrow | Seek backward or forward 10 seconds |
| M | Mute or unmute |
| F | Toggle fullscreen |
| T | Toggle theater mode |

## Run locally

Use Node.js 22 and npm. From a terminal, run the following commands and open the local URL printed by Vite.

```sh
git clone https://github.com/arupdas0825/streamnest.git
cd streamnest
npm ci
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm test` | Run the seat layout, preference and viewing geometry tests |
| `npm run build` | Create the production site in `dist/` |
| `npm run preview` | Serve the production build locally |

For static hosting, use `npm run build` as the build command and `dist` as the publish directory. The repository includes a Vercel configuration with these settings.

## Code guide

The homepage and player shell live in [index.html](index.html). [src/modules](src/modules) handles media loading, playlists, subtitles and playback state. [src/ui](src/ui) contains the React player controls and overlays.

For changes to seat positions, screen curvature or viewing-angle calculations, start with [spatial.js](src/cinema/spatial.js). [renderHall.js](src/cinema/renderHall.js) builds the Three.js scene, positions the camera and maps video onto the screen. The [geometry tests](tests/spatial.test.js) check seat coordinates, front-to-back perspective and screen curvature.
