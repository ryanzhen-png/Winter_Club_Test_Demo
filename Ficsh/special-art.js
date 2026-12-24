// Draw the collection portrait and the underwater mesh texture from one silhouette.
function specialArt(kind){
 const canvas=document.createElement("canvas")
 canvas.width=640;canvas.height=320
 const c=canvas.getContext("2d")
 c.scale(4,4)
 function path(color,d){
  c.fillStyle=color
  c.fill(new Path2D(d))
 }
 function oval(color,x,y,a,b=a,angle=0){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,angle,0,Math.PI*2);c.fill()
 }
 function shade(top,mid,base){
  const g=c.createLinearGradient(0,16,0,63)
  g.addColorStop(0,top);g.addColorStop(.55,mid);g.addColorStop(1,base)
  return g
 }
 function eye(x,y,r){
  oval("#ffedc0",x,y,r+1)
  oval("#101e31",x,y,r)
  oval("white",x-.35*r,y-.4*r,r*.3)
 }
 if(kind==="solar"){
  for(let i=0;i<12;i++){
   c.save();c.translate(59,40);c.rotate(i*Math.PI/6)
   path("#ffb723","M-7 24 L0 40 L7 24Z")
   c.restore()
  }
  path("#ff631b","M91 40 Q126 3 157 6 L137 29 L158 24 L145 41 L158 59 L136 51 L155 75 Q117 65 91 40")
  path(shade("#b52a22","#ffbb23","#fff4ae"),"M5 41 Q40 -11 120 40 Q44 92 5 41")
  for(let i=0;i<6;i++)oval("#fff4ae",48+i*10,39,4,13-i*1.7,.42)
  path("#a72b25","M34 45 Q59 43 75 64 Q45 61 34 45 M8 42 Q9 64 29 67 Q6 67 8 42")
  eye(24,36,4)
 }
 const image=new Image()
 image.src=canvas.toDataURL()
 const texture=document.createElement("canvas")
 texture.width=160;texture.height=80
 const ctx=texture.getContext("2d")
 ctx.drawImage(canvas,0,0,160,80)
 return {image,pixels:ctx.getImageData(0,0,160,80).data}
}
