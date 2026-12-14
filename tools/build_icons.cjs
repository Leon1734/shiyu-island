const fs=require('node:fs');
const path=require('node:path');
const sharp=require('sharp');
const root=path.join(__dirname,'../public');
(async()=>{
  const svg=fs.readFileSync(path.join(root,'app-icon.svg'));
  const folder=path.join(root,'icons');fs.mkdirSync(folder,{recursive:true});
  for(const size of [192,512])await sharp(svg).resize(size,size).png().toFile(path.join(folder,`icon-${size}.png`));
  console.log('Rendered the project vector icon at 192px and 512px.');
})().catch(error=>{console.error(error.message);process.exitCode=1;});
