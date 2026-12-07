import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { auditoriums, loadPreferences, seatInfo, storageKey } from './auditoriums.js';

import {cue,unlockSound} from './roomAudio.js';

const CinemaStudio = lazy(() => import('./CinemaStudio.jsx'));

export default function CinemaExperience({ui, active, apply}) {
  const [request, setRequest] = useState(null);
  const dialog = useRef(null);
  const playback = useRef(null);
  const opener = useRef(null);
  const pending = useRef(null);

  const begin = useCallback((files = null) => {
    if (dialog.current?.open) return;
    const video = ui.vc.video;
    playback.current = !video.paused && !video.ended ? video.currentSrc : null;
    if (playback.current) video.pause();
    pending.current = files;
    setRequest({step: files ? 'choice' : 'studio', title: files ?
      files.find(file => ui.playlistManager.isVideo(file))?.name : (video.currentSrc ? ui.videoTitle.textContent : 'Cinema preview')});
  }, [ui]);

  useEffect(() => {
    const onFiles = event => begin(event.detail);
    const edit = event => {
      opener.current = event.currentTarget.closest('dialog') ? document.activeElement : event.currentTarget;
      if (ui.settingsModal.open) {
        ui.settingsModal.close();
        opener.current = document.activeElement;
      }
      begin();
    };
    const reset = () => { playback.current = null; pending.current = null; setRequest(null); apply(null); };
    const buttons = document.querySelectorAll('[data-open-cinema]');
    buttons.forEach(button => button.addEventListener('click', edit));
    window.addEventListener('sn-choose-cinema', onFiles);
    window.addEventListener('sn-close-player', reset);
    return () => {
      buttons.forEach(button => button.removeEventListener('click', edit));
      window.removeEventListener('sn-choose-cinema', onFiles);
      window.removeEventListener('sn-close-player', reset);
    };
  }, [ui, begin, apply]);

  useEffect(() => {
    if (request && !dialog.current.open) dialog.current.showModal();
    if (!request && dialog.current.open) dialog.current.close();
  }, [request]);

  const finish = (config, commit = true) => {
    const files = pending.current;
    pending.current = null;
    const resume = playback.current && playback.current === ui.vc.video.currentSrc;
    playback.current = null;
    dialog.current.close();
    setRequest(null);
    if(commit && (config?.tone || config?.cues)){unlockSound();cue(config.cues);}
    if (commit) apply(config);
    if (commit && config) {
      try { localStorage.setItem(storageKey, JSON.stringify(config)); } catch { /* Session settings still apply. */ }
    }
    if (files && commit) ui.handleFiles(files, !!config && config.motion && !matchMedia('(prefers-reduced-motion: reduce)').matches);
    else if (resume) ui.vc.play();
    if (!files) opener.current?.focus();
  };

  return <dialog ref={dialog} className={'cinema-dialog ' + (request?.step === 'choice' ? 'mode-choice' : 'studio-wide')}
    aria-labelledby="cinema-dialog-title" onCancel={event => {event.preventDefault(); finish(null, false);}}>
    {request?.step === 'choice' && <div className="choice-body">
      <p className="cn-kicker">StreamNest cinema</p>
      <h2 id="cinema-dialog-title">How would you like to watch?</h2>
      <p className="chosen-film">{request.title}</p>
      <button aria-labelledby="mode-cinema-title" className="mode-card featured" onClick={() => setRequest({...request, step: 'studio'})}>
        <span className="material-symbols-rounded" aria-hidden="true">video_library</span>
        <span><strong id="mode-cinema-title">Enter Cinema Experience</strong><small>Choose your auditorium, screen and seat.</small></span><b aria-hidden="true">›</b>
      </button>
      <button aria-labelledby="mode-standard-title" className="mode-card" onClick={() => finish(null)}>
        <span className="material-symbols-rounded" aria-hidden="true">play_arrow</span>
        <span><strong id="mode-standard-title">Play normally</strong><small>Open the standard player.</small></span><b aria-hidden="true">›</b>
      </button>
      <button className="cn-link" onClick={() => finish(null, false)}>Cancel</button>
    </div>}
    {request?.step === 'studio' && <Suspense fallback={<p id="cinema-dialog-title" className="choice-body">Opening auditorium…</p>}>
      <CinemaStudio previewOnly={!pending.current && !ui.vc.video.currentSrc} initial={active || loadPreferences()} title={request.title} canExit={!!active && !!ui.vc.video.currentSrc && !pending.current}
        onConfirm={finish} onExit={() => finish(null)} onCancel={() => pending.current ?
          setRequest({...request, step: 'choice'}) : finish(null, false)} />
    </Suspense>}
  </dialog>;
}

export function environmentLabel(config) {
  return config ? auditoriums[config.preset].name + ' · ' + seatInfo(config).id : 'Cinema Environment';
}
