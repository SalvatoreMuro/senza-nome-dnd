'use strict';
(()=>{
 // Un solo percorso per i caricamenti e per la preparazione locale delle illustrazioni.
 const prefix='data:image/webp;base64,';
 const accept='image/jpeg,image/png,image/webp,image/gif,image/avif,image/heif,image/heic,.heic,.heif';
 const limiti={
  commento:{maxBytes:1050000,maxSide:2560,quality:.88},
  oggetto:{maxBytes:1049982,maxSide:1400,quality:.86},
  foglio:{maxBytes:2249982,maxSide:2500,quality:.91},
  tavola:{maxBytes:3000000,maxSide:4096,quality:.88}
 };

 // Come senzanome.webp_statico, accetta un solo fotogramma, con eventuali
 // profilo colore e trasparenza. La decodifica dei pixel spetta al browser.
 function dati(uri,tipo='commento'){
  if(!Object.hasOwn(limiti,tipo))return false;
  const {maxBytes,maxSide}=limiti[tipo];
  if(typeof uri!=='string'||uri.length>prefix.length+4*maxBytes/3||!uri.startsWith(prefix))return false;
  const encoded=uri.slice(prefix.length);
  let data;
  const codec=typeof window==='undefined'?nodeBase64:window;
  try{data=codec.atob(encoded)}catch{return false}
  const byte=i=>data.charCodeAt(i);
  const u24=i=>byte(i)+(byte(i+1)<<8)+(byte(i+2)<<16);
  if(data.length<26||data.length>maxBytes||data.slice(0,4)!=='RIFF'||data.slice(8,12)!=='WEBP'||
     byte(7)!==0||u24(4)!==data.length-8||codec.btoa(data)!==encoded)return false;
  let flags=0,alpha=false,frame=false,width,height,canvasWidth,canvasHeight;
  for(let i=12;i<data.length;){
   if(frame||i+8>data.length)return false;
   const type=data.slice(i,i+4),size=u24(i+4);
   if(!size||byte(i+7)!==0)return false;
   i+=8;
   if(i+size>data.length||(size%2&&byte(i+size)!==0))return false;
   switch(type){
    case 'VP8X':
     if(i!==20||size!==10||u24(i+1)!==0)return false;
     flags=byte(i);
     if(flags & ~48)return false;
     canvasWidth=1+u24(i+4);canvasHeight=1+u24(i+7);
     break;
    case 'ICCP':
     if(!(flags&32)||alpha)return false;
     flags-=32;
     break;
    case 'ALPH':
     if(!(flags&16)||alpha||size<2)return false;
     alpha=true;
     break;
    case 'VP8 ':
     if(size<=10||alpha!==!!(flags&16)||(byte(i)&17)!==16||(u24(i)>>5)>=size-10||
        data.slice(i+3,i+6)!=='\x9d\x01\x2a')return false;
     width=byte(i+6)+((byte(i+7)&63)<<8);
     height=byte(i+8)+((byte(i+9)&63)<<8);
     frame=true;
     break;
    case 'VP8L':
     if(alpha||size<=5||byte(i)!==47||byte(i+4)>=32)return false;
     width=1+(u24(i+1)&16383);
     height=1+((u24(i+2)>>6)&16383);
     frame=true;
     break;
    default:return false;
   }
   i+=size+(size%2);
  }
  return frame&&!(flags&32)&&width>0&&height>0&&width<=maxSide&&height<=maxSide&&
   (!canvasWidth||(width===canvasWidth&&height===canvasHeight))&&data;
 }
 const nodeBase64={
  atob:value=>Buffer.from(value,'base64').toString('latin1'),
  btoa:value=>Buffer.from(value,'latin1').toString('base64')
 };
 const valida=(uri,tipo)=>!!dati(uri,tipo);

 const unreadable='Non riesco ad aprire questa immagine. Prova con un JPEG o un PNG.';
 const unsupported='Scegli un file JPEG, PNG, WebP, GIF, AVIF, HEIC o HEIF.';
 const noWebp='Questo browser non riesce a creare immagini WebP. Prova con un browser aggiornato.';
 function read(file,method){
  return new Promise((resolve,reject)=>{
   const reader=new FileReader();
   reader.onload=()=>resolve(reader.result);
   reader.onerror=reader.onabort=()=>reject(new Error(unreadable));
   reader[method](file);
  });
 }
 function checkSize(width,height){
  if(!(width>0&&height>0))throw new Error(unreadable);
  if(width*height>64000000||Math.max(width,height)>32768){
   throw new Error('Immagine troppo grande. Riducila a 64 megapixel e a 32.768 pixel per lato al massimo.');
  }
 }

 // Verifica la firma anche se il file è stato rinominato. Intercetta le
 // dimensioni eccessive già nell'intestazione, prima di allocare la bitmap.
 function inspect(buffer,dimensions=checkSize){
  const d=new DataView(buffer);
  if(d.byteLength<10)throw new Error(unreadable);
  const tag=i=>String.fromCharCode(...new Uint8Array(buffer,i,4));
  if(d.getUint16(0)===0xffd8&&d.getUint8(2)===0xff){
   // I JPEG possono avere più segmenti di metadati prima del marcatore SOF.
   let i=2;
   while(i+9<=d.byteLength&&d.getUint8(i)===0xff){
    const marker=d.getUint8(++i);
    if(marker===0xff)continue;
    if(marker>=0xc0&&marker<=0xcf&&![0xc4,0xc8,0xcc].includes(marker)){
     dimensions(d.getUint16(i+6),d.getUint16(i+4));
     break;
    }
    if(marker===0xda||marker===0xd9)break;
    i+=1+d.getUint16(i+1);
   }
   return 'jpeg';
  }
  if(d.byteLength>=24&&d.getUint32(0)===0x89504e47&&d.getUint32(4)===0x0d0a1a0a){
   dimensions(d.getUint32(16),d.getUint32(20));
   return 'png';
  }
  if(tag(0)==='GIF8'){
   dimensions(d.getUint16(6,true),d.getUint16(8,true));
   return 'gif';
  }
  if(d.byteLength>=26&&tag(0)==='RIFF'&&tag(8)==='WEBP'){
   const type=tag(12);
   if(type==='VP8X'&&d.byteLength>=30)dimensions(1+(d.getUint32(24,true)&0xffffff),1+(d.getUint32(26,true)>>>8));
   if(type==='VP8 '&&d.byteLength>=30)dimensions(d.getUint16(26,true)&16383,d.getUint16(28,true)&16383);
   if(type==='VP8L')dimensions(1+(d.getUint16(21,true)&16383),1+((d.getUint32(21,true)>>>14)&16383));
   return 'webp';
  }
  if(d.byteLength>=16&&tag(4)==='ftyp'){
   const brands=[tag(8)];
   for(let i=16;i+4<=Math.min(d.getUint32(0),d.byteLength);i+=4)brands.push(tag(i));
   const bytes=new Uint8Array(buffer);
   for(let i=bytes.indexOf(105,4);i>=0&&i+16<=d.byteLength;i=bytes.indexOf(105,i+1)){
    if(tag(i)==='ispe'&&d.getUint32(i-4)===20)dimensions(d.getUint32(i+8),d.getUint32(i+12));
   }
   if(brands.some(b=>/^avi[fs]$/.test(b)))return 'avif';
   if(brands.some(b=>/^hei[cxms]$|^hev[cxms]$/.test(b)))return 'heic';
   if(brands.some(b=>b==='mif1'||b==='msf1'))return 'heif';
  }
  throw new Error(unsupported);
 }
 async function decode(file){
  if(!file?.size)throw new Error(unreadable);
  if(file.size>30000000)throw new Error('Scegli un’immagine di massimo 30 MB.');
  if(typeof file.slice!=='function')throw new Error(unreadable);
  if(file.type&&file.type!=='application/octet-stream'&&!/^image\/(jpe?g|png|webp|gif|avif|heic|heif)$/i.test(file.type)){
   throw new Error(unsupported);
  }
  const header=file.slice(0,262144);
  const format=inspect(await read(header,'readAsArrayBuffer'));
  const source=file.slice(0,file.size,'image/'+format);
  if(typeof window.createImageBitmap==='function'){
   try{return await window.createImageBitmap(source,{imageOrientation:'from-image'})}catch{}
  }
  try{
   const image=new Image();
   image.src=await read(source,'readAsDataURL');
   await image.decode();
   return image;
  }catch{throw new Error(unreadable)}
 }

 async function render(canvas,image,width,height,quality){
  try{
   // Disegna solo i pixel dell'originale su fondo trasparente, senza EXIF.
   canvas.width=width;canvas.height=height;
   const ctx=canvas.getContext('2d');
   ctx.imageSmoothingQuality='high';
   ctx.drawImage(image,0,0,width,height);
   return await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));
  }catch{throw new Error(noWebp)}
 }
 async function converti(file,tipo='commento'){
  if(!Object.hasOwn(limiti,tipo))throw new Error('Destinazione della foto non valida.');
  const {maxBytes,maxSide,quality}=limiti[tipo];
  const image=await decode(file);
  const canvas=document.createElement('canvas');
  try{
   const width=image.naturalWidth||image.width,height=image.naturalHeight||image.height;
   checkSize(width,height);
   let scale=Math.min(1,maxSide/Math.max(width,height));
   for(let i=0;i<8;i++){
    const w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
    const blob=await render(canvas,image,w,h,i===0 ? quality : .76);
    if(blob?.type!=='image/webp')throw new Error(noWebp);
    if(blob.size<=maxBytes){
     const uri=await read(blob,'readAsDataURL');
     if(!valida(uri,tipo))throw new Error(noWebp);
     return uri;
    }
    // Prima riduci solo la qualità per conservare i dettagli delle mappe.
    if(i>0)scale*=Math.min(.9,.95*Math.sqrt(maxBytes/blob.size));
   }
   throw new Error('Non riesco a comprimere questa immagine. Scegline una più piccola.');
  }finally{
   image.close?.();
   canvas.width=canvas.height=0;
  }
 }
 if(typeof window!=='undefined')window.immaginiWebP={accept,converti,dati,valida};
 else module.exports={prefix,limiti,valida,inspect,checkSize};
})();
