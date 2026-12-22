// Original vector illustrations. Regenerate with npm run art; no runtime rendering dependency.
import { mkdirSync, writeFileSync } from "node:fs";
const dir = new URL("../frontend/public/art/", import.meta.url);
mkdirSync(dir, { recursive: true });
const save = (name, view, body) => writeFileSync(new URL(`${name}.svg`, dir),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" fill="none">${body}</svg>\n`);
const colors = {
  emerald: ["d5fff1","52ffcc","02d79e","007362","003731","47ffce"],
  violet: ["fbeaff","bf93ff","8c4bfa","4822af","1e0a65","c29aff"],
  gold: ["fffce4","ffdf79","ffa623","d56206","813003","ffea9b"],
  slate: ["d6ffff","86eaff","20bcff","0751b8","062567","79f8ff"],
};
const stops = (palette, offsets) => palette.map((color,i) =>
  `<stop offset="${offsets?.[i] ?? (i/(palette.length-1)).toFixed(2)}" stop-color="#${color}"/>`).join("");
const defs = `<defs>
<radialGradient id="porcelain" cx=".37" cy=".23" r=".8">${stops(["ffffff","f7fcff","dce6f5","9fb6c6"])}</radialGradient>
<linearGradient id="steel">${stops(["071126","476279","192535","070d1c","2d4459","12152a","637896","0d1324"])}</linearGradient>
<linearGradient id="shine" x2="0" y2="1"><stop stop-color="white" stop-opacity=".93"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
<linearGradient id="trail">${stops(["00a899","9cfff5","20f9b5","4499ff","d9afff","7b45fc"])}</linearGradient>
<radialGradient id="floor">${stops(["ffffff","65ffe9","04bfaa","123f4b","030c19"])}</radialGradient>
${Object.entries(colors).map(([name,p])=>`
<radialGradient id="${name}" cx=".38" cy=".22" r=".81">${stops(p,[0,.18,.45,.74,.92,1])}</radialGradient>
<radialGradient id="${name}Fog"><stop stop-color="#${p[2]}" stop-opacity=".63"/><stop offset="1" stop-color="#${p[2]}" stop-opacity="0"/></radialGradient>`).join("")}
<filter id="blur" x="-50%" y="-90%" width="200%" height="280%"><feGaussianBlur stdDeviation="6"/></filter>
<path id="star" d="M-12 0Q0 -1 0 -15Q1 -1 12 0Q1 1 0 15Q-1 1 -12 0" fill="white"/>
</defs>`;
function ball(x,y,r,shade,number,angle=0){
  const base = colors[shade];
  return `<g transform="translate(${x} ${y}) scale(${r/100})">
  <circle r="100" fill="url(#${shade})" stroke="#${base[1]}" stroke-width=".8"/>
  <path d="M-94 7A94 94 0 0 1 68 -64C24 -86 -57 -49 -94 7" fill="url(#shine)" opacity=".72"/>
  <path d="M-74 59Q6 127 76 52Q0 142 -74 59" fill="#${base[1]}" opacity=".54"/>
  ${number?`<g transform="rotate(${angle}) translate(5 4)">
  <circle r="59" stroke="#${base[0]}" stroke-width="2" opacity=".69"/>
  <circle r="54" fill="#${base[3]}"/>
  <circle cy="1.6" r="53" fill="url(#porcelain)"/>
  <circle r="49" stroke="white" stroke-width="2.4" opacity=".76"/>
  <text y="25" x="-1" fill="#0c1527" font-family="Arial, sans-serif" font-size="${number>9?62:76}" font-weight="900" letter-spacing="-4" text-anchor="middle">${number}</text>
  </g>`:""}
  <ellipse cx="-8" cy="-82" rx="32" ry="9" transform="rotate(-30)" fill="white" opacity=".64" filter="url(#blur)"/>
  <ellipse cx="-5" cy="-87" rx="17" ry="4" transform="rotate(-30)" fill="white" opacity=".84"/>
  <path d="M80 -48Q108 6 71 47Q95 6 80 -48" fill="white" opacity=".6"/>
  </g>`;
}
function dust(w,h,n,seed){
  let s=seed;
  const rnd=()=> (s=s*16807%2147483647)/2147483647;
  return Array.from({length:n},(_,i)=>{
    const x=Math.round((rnd()*.92+.04)*w),y=Math.round((rnd()*.86+.06)*h);
    const tint=["5ffff2","ad76ff","ffcf69","17e5ae"][i%4];
    if(i%13===0)return `<use href="#star" transform="translate(${x} ${y}) scale(${(.16+rnd()*.6).toFixed(2)})"/>`;
    if(i%6===0)return `<path d="M0 0l10 -3l-1 5l-10 3Z" transform="translate(${x} ${y}) rotate(${Math.round(rnd()*170)})" fill="#${tint}"/>`;
    return `<circle cx="${x}" cy="${y}" r="${(.3+rnd()*1.6).toFixed(1)}" opacity="${(.26+rnd()*.72).toFixed(2)}" fill="#${tint}"/>`;
  }).join("");
}
function stage(){
  return `<g transform="translate(365 416)">
    <ellipse rx="316" ry="98" fill="url(#emeraldFog)" opacity=".65"/>
    ${[34,19,0].map((y,i)=>`<g transform="translate(0 ${y}) scale(${1-i*.064} 1)">
      <path d="M-229 0v14a229 51 0 0 0 458 0V0" fill="url(#steel)"/>
      <ellipse rx="229" ry="51" fill="${i===2?"url(#floor)":"#081423"}" stroke="url(#trail)" stroke-width="2"/>
      <path d="M-228 5a228 51 0 0 0 456 0" stroke="url(#trail)" stroke-width="${i===1?6:2}"/>
    </g>`).join("")}
    ${[180,166,144,89].map(r=>`<ellipse rx="${r}" ry="${r*.22}" stroke="#95fff8" opacity=".68" stroke-width="1.5"/>`).join("")}
    <ellipse rx="110" ry="12" fill="#acfff3" filter="url(#blur)"/>
  </g>`;
}
save("orbit","0 0 740 540",`${defs}
<ellipse cx="493" cy="235" rx="244" ry="232" fill="url(#violetFog)"/>
<ellipse cx="316" cy="282" rx="310" ry="265" fill="url(#emeraldFog)"/>
${dust(740,480,179,292)}
${stage()}
<g transform="rotate(-19 370 260)" stroke="url(#trail)">
<ellipse cx="370" cy="260" rx="333" ry="100" opacity=".4"/>
<ellipse cx="370" cy="260" rx="316" ry="91" stroke-width="2"/>
<ellipse cx="370" cy="260" rx="304" ry="81" stroke-dasharray="2 9"/>
</g>
${ball(198,122,42,"slate",16,-22)}
${ball(565,120,59,"gold",12,20)}
${ball(615,299,24,"emerald")}
${ball(328,63,13,"gold")}
${ball(130,278,18,"violet")}
${ball(368,216,136,"emerald",7,-12)}
${ball(503,297,89,"violet",24,16)}
<g transform="rotate(-19 370 260)" stroke="url(#trail)">
<path d="M54 260a316 91 0 0 0 632 0" stroke-width="6" filter="url(#blur)"/>
<path d="M54 260a316 91 0 0 0 632 0" stroke-width="2.5"/>
<path d="M37 260a333 100 0 0 0 666 0"/>
</g>
${ball(227,331,72,"gold",3,-21)}
${ball(621,400,32,"slate",8,16)}
${ball(91,383,11,"emerald")}
<use href="#star" transform="translate(282 112) scale(1.45)"/><use href="#star" x="540" y="220"/><use href="#star" x="193" y="274"/>`);
for(const [i,tone] of Object.keys(colors).entries()){
  const other=["slate","emerald","violet","gold"][i];
  save(tone,"0 0 600 240",`${defs}
  <rect width="600" height="240" fill="#0a1222"/>
  <ellipse cx="358" cy="138" rx="432" ry="265" fill="url(#${tone}Fog)"/>
  ${dust(600,240,72,87+i)}
  <g transform="rotate(-16 360 120)" stroke="#${colors[tone][1]}">${[0,8,24,27,43].map(r=>`<ellipse cx="360" cy="120" rx="${310+r}" ry="${60+r}" opacity=".45"/>`).join("")}</g>
  ${ball(533,70,42,other,16+i,16)}${ball(245,102,21,tone)}
  ${ball(389,132,107,tone,[7,24,12,8][i],-13+i*8)}
  ${ball(265,205,53,other,9,-19)}<use href="#star" x="327" y="48"/>`);
}
