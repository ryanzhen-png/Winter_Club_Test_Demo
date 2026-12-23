const submarineId=3
function subCockpit(context,width,height,depth,speed){
 const c=context
 c.save()
 const radius=Math.min(width,height)*.23
 c.beginPath()
 c.roundRect(0,0,width,height,radius)
 const rim=c.createLinearGradient(0,0,0,height)
 rim.addColorStop(0,"#637c87");rim.addColorStop(.4,"#1c3641");rim.addColorStop(1,"#081e29")
 for(const [size,color] of [[54,"#06161f"],[48,rim],[16,"#dc911b"],[9,"#795127"]]){
  c.lineWidth=size;c.strokeStyle=color;c.stroke()
 }
 for(const side of [16,width-16]){
  for(let y=radius;y<=height-radius;y+=52){
   c.beginPath();c.arc(side,y,4,0,2*Math.PI)
   c.fillStyle="#93a8aa";c.fill();c.lineWidth=2;c.strokeStyle="#05151c";c.stroke()
  }
 }
 c.translate(width/2,height-17)
 c.scale(Math.min(1,width/480),1)
 c.fillStyle="#0b222d";c.strokeStyle="#527282";c.lineWidth=3
 c.beginPath();c.roundRect(-154,-39,308,50,12);c.fill();c.stroke()
 c.textAlign="center";c.fillStyle="#95ffe0";c.font="bold 14px monospace"
 c.fillText("SUB  |  "+depth.toFixed(1)+" m  |  "+speed.toFixed(1)+" km/h",0,-13)
 c.restore()
}
