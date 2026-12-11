import {latestRelease,updateURL} from './updates.js';

// Even an older cached entry page checks the current release before starting a game.
let redirect=false;
try{
 const latest=await latestRelease();
 if(latest.id!==document.documentElement.dataset.release){
  redirect=true;location.replace(updateURL(latest.id));
 }
}catch{
 // A temporary network failure must not prevent a cached game from opening.
}
if(!redirect)await import('./native-app.js');
