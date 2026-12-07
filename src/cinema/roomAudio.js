// Optional synthetic room tone. Only a user gesture can unlock the audio bus.
let context,source,gain;
export function unlockSound(){
  try {
    context ||= new AudioContext();
    context.resume().catch(()=>{});
  } catch { /* Silent cinema on browsers without Web Audio. */ }
}
export function cue(volume){
  if(!volume || !context || context.state!=='running')return;
  const oscillator=context.createOscillator(), envelope=context.createGain(), t=context.currentTime;
  oscillator.frequency.value=510;envelope.gain.setValueAtTime(.025*volume/100,t);
  envelope.gain.exponentialRampToValueAtTime(.0001,t+.075);
  oscillator.connect(envelope).connect(context.destination);oscillator.start();oscillator.stop(t+.08);
  oscillator.onended=()=>{oscillator.disconnect();envelope.disconnect();};
}
export function stopTone(){
  if(source){source.stop();source.disconnect();gain.disconnect();source=null;}
}
export function startTone(volume){
  stopTone();if(!volume || !context)return;
  const rate=context.sampleRate,buffer=context.createBuffer(1,rate*2,rate),data=buffer.getChannelData(0);
  let low=0;for(let i=0;i<data.length;i++){low=.98*low+.02*(Math.random()*2-1);data[i]=low;}
  source=context.createBufferSource();gain=context.createGain();source.buffer=buffer;source.loop=true;
  gain.gain.value=.16*volume/100;source.connect(gain).connect(context.destination);source.start();
}
