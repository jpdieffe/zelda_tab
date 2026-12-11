export const validRelease=id=>typeof id==='string'&&/^turtles-[a-f0-9]{12}$/.test(id);

export async function latestRelease(base=document.baseURI){
 const url=new URL('release.json',base);url.searchParams.set('check',Date.now());
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5000);
 try{
  const response=await fetch(url,{cache:'no-store',signal:controller.signal});
  if(!response.ok)throw Error('Could not check for updates. Check your connection and try again.');
  const release=await response.json();
  if(!validRelease(release.id))throw Error('The update is not ready yet. Please try again.');
  return release;
 }finally{clearTimeout(timer);}
}

export function updateURL(id,href=location.href,base=document.baseURI){
 if(!validRelease(id))throw Error('Invalid game release.');
 const url=new URL(`releases/${id}/index.html`,base);
 url.search=new URL(href).search;url.searchParams.set('update',Date.now());
 return url.href;
}
