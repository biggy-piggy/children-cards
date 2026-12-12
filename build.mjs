import fs from 'node:fs/promises';
import sharp from 'sharp';

const animals = JSON.parse(await fs.readFile('animals.json', 'utf8'));
const only = new Set((process.argv.find(x => x.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean));
await fs.mkdir('cards', { recursive: true });

function xml(s) { return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c])); }

async function cutout(file, crop) {
  let source = sharp(file);
  if (crop) {
    const {width, height} = await source.metadata();
    source = source.extract({left:Math.floor(crop.left*width),top:Math.floor(crop.top*height),width:Math.floor(crop.width*width),height:Math.floor(crop.height*height)});
  }
  const {data, info} = await source.ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const {width:w,height:h}=info;
  const seen=new Uint8Array(w*h);
  const queue=new Int32Array(w*h);
  let head=0, tail=0;
  const isBackdrop=i=>{
    const j=i*4, r=data[j],g=data[j+1],b=data[j+2],a=data[j+3];
    return a<8 || (Math.min(r,g,b)>=202 && Math.max(r,g,b)-Math.min(r,g,b)<18);
  };
  const push=i=>{if(!seen[i] && isBackdrop(i)){seen[i]=1;queue[tail++]=i;}};
  for(let x=0;x<w;x++){push(x);push((h-1)*w+x);}
  for(let y=0;y<h;y++){push(y*w);push(y*w+w-1);}
  while(head<tail){const i=queue[head++],x=i%w,y=Math.floor(i/w);if(x)push(i-1);if(x<w-1)push(i+1);if(y)push(i-w);if(y<h-1)push(i+w);}
  let minX=w,minY=h,maxX=0,maxY=0;
  for(let i=0;i<w*h;i++){
    const j=i*4;
    if(seen[i])data[j+3]=0;
    if(data[j+3]>10){const x=i%w,y=Math.floor(i/w);minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
  }
  if(minX>maxX)throw new Error(`No subject in ${file}`);
  const image=sharp(data,{raw:{width:w,height:h,channels:4}}).extract({left:minX,top:minY,width:maxX-minX+1,height:maxY-minY+1});
  return {image,removed:tail,total:w*h};
}

for(const item of animals){
  if (only.size && !only.has(item.id)) continue;
  const {image,removed,total}=await cutout(`sources/${item.id}.png`, item.crop);
  const figure=await image.resize(620,700,{fit:'inside'}).png().toBuffer();
  const meta=await sharp(figure).metadata();
  const left=Math.round((720-meta.width)/2),top=Math.round(60+(700-meta.height)/2);
  const fontSize=item.sound.length>8?72:84;
  const labels=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1040"><style>
    .sound{font-family:'Arial Rounded MT Bold','Arial Rounded Bold',Arial,sans-serif;font-size:${fontSize}px;font-weight:900;fill:#111;letter-spacing:-1px}
    .animal{font-family:'Arial Rounded MT Bold','Arial Rounded Bold',Arial,sans-serif;font-size:48px;font-weight:700;fill:#222}
  </style><text x="360" y="874" text-anchor="middle" class="sound">${xml(item.sound)}</text><text x="360" y="963" text-anchor="middle" class="animal">${xml(item.animal)}</text></svg>`);
  const file=`cards/${item.id}.webp`;
  await sharp({create:{width:720,height:1040,channels:4,background:{r:255,g:255,b:255,alpha:0}}})
    .composite([{input:figure,left,top},{input:labels,left:0,top:0}])
    .webp({quality:84,effort:6,alphaQuality:100}).toFile(file);
  console.log(`${file}: ${meta.width}x${meta.height} figure, ${Math.round(removed/total*100)}% backdrop removed`);
}
