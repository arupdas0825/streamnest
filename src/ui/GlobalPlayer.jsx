import React, { useState, useEffect } from 'react';
import { PlayerProvider, usePlayerContext } from '../context/PlayerContext.jsx';
import CinemaExperience, {environmentLabel} from '../cinema/CinemaExperience.jsx';
import {sceneStyle} from '../cinema/auditoriums.js';
import '../cinema/cinema.css';
import {createPortal} from 'react-dom';
import {startTone,stopTone} from '../cinema/roomAudio.js';
import SpatialView from '../cinema/SpatialView.jsx';
import MiniPlayer from './MiniPlayer.jsx';
import AmbientTheater from './AmbientTheater.jsx';
import EpisodesDrawer from './EpisodesDrawer.jsx';
import AudioTracksDrawer from './AudioTracksDrawer.jsx';
import NextEpisodeOverlay from './NextEpisodeOverlay.jsx';
import SkipOverlay from './SkipOverlay.jsx';

const GlobalPlayerContent = ({ videoCore, uiController }) => {
  const { viewMode, videoTitle, isTheaterMode, expand, close, toggleTheater, openFull, minimize } = usePlayerContext();
  const [cinema, setCinema] = useState(null);
  useEffect(() => {
    const room = uiController.playerContainer.querySelector('.playback-room');
    const enabled = !!cinema && viewMode === 'full';
    room.classList.toggle('room-scene', enabled);
    if (enabled) {
      for (const [key, value] of Object.entries(sceneStyle(cinema))) room.style.setProperty(key, value);
    } else {
      room.removeAttribute('style');
    }
    uiController.playerContainer.querySelector('#cinema-quick-open').textContent = environmentLabel(cinema);
  }, [cinema, viewMode, uiController]);

  useEffect(()=>{
    if(viewMode!=='full'||!cinema?.tone)return;
    const sync=()=>{if(document.hidden||videoCore.video.paused)stopTone();else startTone(cinema.tone);};
    sync();videoCore.video.addEventListener('playing',sync);videoCore.video.addEventListener('pause',sync);
    document.addEventListener('visibilitychange',sync);
    return ()=>{stopTone();videoCore.video.removeEventListener('playing',sync);videoCore.video.removeEventListener('pause',sync);document.removeEventListener('visibilitychange',sync);};
  },[viewMode,cinema,videoCore]);

  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    
    const handleMinimize = () => minimize();
    const handleOpen = (e) => openFull(e.detail.title);
    const handleTheater = () => toggleTheater();
    const handleClose = () => {
      close();
    };

    window.addEventListener('sn-minimize-player', handleMinimize);
    window.addEventListener('sn-open-player', handleOpen);
    window.addEventListener('sn-toggle-theater', handleTheater);
    window.addEventListener('sn-close-player', handleClose);

    return () => {
      window.removeEventListener('sn-minimize-player', handleMinimize);
      window.removeEventListener('sn-open-player', handleOpen);
      window.removeEventListener('sn-toggle-theater', handleTheater);
      window.removeEventListener('sn-close-player', handleClose);
    };
  }, [minimize, openFull, toggleTheater, close, videoCore]);

  useEffect(() => {
    const videoContainer = uiController.playerContainer;
    const playerScreen = document.getElementById('player-screen');
    const landingScreen = document.getElementById('landing-screen');
    const miniTarget = document.getElementById('mini-player-video-target');

    if (!videoContainer || !playerScreen || !landingScreen) return;

    if (viewMode === 'full') {
      // Return to full screen
      if (playerScreen !== videoContainer.parentElement) playerScreen.appendChild(videoContainer);
      playerScreen.classList.add('active');
      landingScreen.classList.remove('active');
      videoContainer.classList.remove('is-mini');
      
      if (isTheaterMode) {
        videoContainer.classList.add('is-theater');
      } else {
        videoContainer.classList.remove('is-theater');
      }
    } else if (viewMode === 'mini') {
      // Switch to mini mode
      if (miniTarget) {
        miniTarget.appendChild(videoContainer);
      }
      playerScreen.classList.remove('active');
      landingScreen.classList.add('active');
      videoContainer.classList.add('is-mini');
    } else if (viewMode === 'none') {
      // Close player
      playerScreen.classList.remove('active');
      landingScreen.classList.add('active');
      videoContainer.classList.remove('is-mini');
      if (playerScreen !== videoContainer.parentElement) playerScreen.appendChild(videoContainer);
    }
  }, [viewMode, isTheaterMode, uiController]);

  if (!isMounted) return null;

  return (
    <>
      <CinemaExperience ui={uiController} active={cinema} apply={setCinema} />
      {viewMode === 'full' && (
        <>
          {cinema && createPortal(<SpatialView config={cinema} video={videoCore.video} onReady={()=>{
            if(videoCore.pendingCinemaUrl && videoCore.pendingCinemaUrl===videoCore.video.src){
              videoCore.pendingCinemaUrl=null;videoCore.play();
            }
          }}/>,uiController.playerContainer)}
          <AmbientTheater videoElement={videoCore.video} isActive={!cinema} />
          <EpisodesDrawer />
          <AudioTracksDrawer />
          <NextEpisodeOverlay videoCore={videoCore} />
          <SkipOverlay videoCore={videoCore} />
        </>
      )}
      {viewMode === 'mini' && (
        <MiniPlayer 
          videoCore={videoCore} 
          title={videoTitle} 
          onExpand={expand} 
          onClose={() => {
            window.dispatchEvent(new CustomEvent('sn-close-player'));
          }} 
        />
      )}
    </>
  );
};

const GlobalPlayer = ({ videoCore, uiController }) => {
  return (
    <PlayerProvider>
      <GlobalPlayerContent videoCore={videoCore} uiController={uiController} />
    </PlayerProvider>
  );
};

export default GlobalPlayer;
