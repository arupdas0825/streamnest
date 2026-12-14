import { VideoCore } from './modules/VideoCore.js';
import { SubtitleEngine } from './modules/SubtitleEngine.js';
import { AudioCore } from './modules/AudioCore.js';
import { ThemeManager } from './modules/ThemeManager.js';
import { UIController } from './modules/UIController.jsx';
import { initLandingMotion } from './modules/LandingMotion.js';

document.addEventListener('DOMContentLoaded', () => {
  initLandingMotion();

  const videoElement = document.getElementById('main-video');
  const videoCore = new VideoCore(videoElement);
  const subtitleEngine = new SubtitleEngine(videoElement);
  const audioCore = new AudioCore(videoElement);
  const themeManager = new ThemeManager();
  
  new UIController(videoCore, subtitleEngine, audioCore, themeManager);

  console.log("StreamNest Pro Edition Ready.");
});
