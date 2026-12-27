// Screen coordinates belong to a single desktop, never to the live session.
export function geometry(screens,current,gap=0){
 const screensOnly=screens.filter(s=>!s.isInternal)
 const panels=[...(screensOnly.length===3?screensOnly:screens)].sort((a,b)=>a.left-b.left)
 const index=panels.findIndex(s=>s===current)
 if(panels.length!==3||index<0||panels.some((s,i)=>s.width<=0||s.height<=0||i&&s.left<panels[i-1].left+panels[i-1].width))return null
 const widths=panels.map(s=>s.width/s.height),seam=Number(gap)*widths[0]/100
 return {index,width:100*(widths.reduce((a,b)=>a+b,0)+2*seam)/widths[index],left:-100*(widths.slice(0,index).reduce((a,b)=>a+b,0)+index*seam)/widths[index]}
}
