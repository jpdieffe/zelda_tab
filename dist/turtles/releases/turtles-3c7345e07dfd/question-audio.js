import {questionRecordings} from './question-recordings.js';
const recordingRoot=new URL(import.meta.url.includes('/turtles/releases/')?'../../../question-recordings/':'./question-recordings/',import.meta.url);
// Keep the current utterance alive and recover when a device's speech engine
// accepts a request without starting it. A new question always cancels retries.
let active=null;
function clearPending(job){
 clearTimeout(job.timer);
 if(job.voices)window.speechSynthesis?.removeEventListener?.('voiceschanged',job.voices);
 job.voices=null;
}
export function stopQuestionAudio(){
 const old=active;active=null;
 if(old){clearPending(old);if(old.audio){old.audio.pause();old.audio.removeAttribute('src');old.audio.load();}}
 try{window.FairyAndroid?.stopSpeech?.();}catch{}
 try{window.speechSynthesis?.cancel();}catch{}
}
export function speakQuestion(text,onError=()=>{}){
 stopQuestionAudio();
 const job=active={text,onError,attempts:0,started:false};
 const fail=()=>{if(active!==job)return;clearPending(job);onError();};
 const browserSpeak=()=>{
  if(active!==job)return;
  clearPending(job);
  const synth=window.speechSynthesis;
  if(!synth||!window.SpeechSynthesisUtterance){fail();return;}
  if(job.attempts++>=2){fail();return;}
  job.started=false;
  try{
   // Ignore cancellation events from an older attempt, including synchronous ones.
   job.utterance=null;synth.cancel();
   const utterance=job.utterance=new window.SpeechSynthesisUtterance(text);
   utterance.lang='en-US';utterance.rate=.85;
   const voices=synth.getVoices?.()||[];
   const english=voices.filter(v=>/^en(?:-|$)/i.test(v.lang));
   const voice=english.find(v=>v.localService)||english[0];if(voice)utterance.voice=voice;
   const current=()=>active===job&&job.utterance===utterance;
   utterance.onstart=()=>{if(current()){job.started=true;clearPending(job);}};
   utterance.onend=()=>{if(current())clearPending(job);};
   utterance.onerror=event=>{
    if(!current())return;
    clearPending(job);
    if(event.error==='not-allowed'){fail();return;}
    job.timer=setTimeout(browserSpeak,100);
   };
   if(!voices.length){
    job.voices=()=>{if(current()&&!job.started)browserSpeak();};
    synth.addEventListener?.('voiceschanged',job.voices);
   }
   job.timer=setTimeout(browserSpeak,2500);
   synth.resume();synth.speak(utterance);
  }catch{fail();}
 };
 const synthesis=()=>{
 // Native failures must not prevent the browser fallback.
 try{
  if(window.FairyAndroid?.speak?.(text)){
   if(typeof window.FairyAndroid.isSpeaking==='function'){
    let checks=0;
    const check=()=>{
     if(active!==job)return;
     try{if(window.FairyAndroid.isSpeaking()){job.started=true;return;}}catch{}
     if(++checks<20)job.timer=setTimeout(check,100);
     else{try{window.FairyAndroid.stopSpeech?.();}catch{}browserSpeak();}
    };
    job.timer=setTimeout(check,100);
   }
   return;
  }
 }catch{}
 browserSpeak();
 };
 const files=questionRecordings(text);
 if(files&&typeof window.Audio==='function'){
  let index=0;
  const play=()=>{
   if(active!==job)return;
   const audio=job.audio=new window.Audio(new URL(files[index],recordingRoot).href);
   const current=()=>active===job&&job.audio===audio;
   const fallback=()=>{if(!current())return;clearPending(job);job.audio=null;audio.pause();synthesis();};
   audio.onplaying=()=>{if(current()){job.started=true;clearPending(job);}};
   audio.onended=()=>{if(!current())return;clearPending(job);if(++index<files.length)play();};
   audio.onerror=fallback;
   job.timer=setTimeout(fallback,8000);
   try{audio.play()?.catch(fallback);}catch{fallback();}
  };
  play();return;
 }
 synthesis();
}
