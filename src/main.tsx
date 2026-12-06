import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createWorld, type World } from './world';
import './style.css';

function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const stick = useRef<HTMLDivElement>(null);
  const active = useRef<number | null>(null);
  const [status,setStatus] = useState('Preparing your meadow…');
  const [ready,setReady] = useState(false);
  const [sound,setSound] = useState(false);
  const [help,setHelp] = useState(false);
  const [photo,setPhoto] = useState(false);
  const [time,setTime] = useState('Morning');
  const [tip,setTip] = useState('Drag to look around');
  useEffect(() => {
    let alive = true;
    try {
      const w = createWorld(canvas.current!, (label) => { if(alive) setTime(label); }, (label) => { if(alive) setTip(label); });
      world.current = w;
      setReady(true);
      setStatus('');
    } catch(e) {
      console.error(e);
      const detail=e instanceof Error?e.message:String(e);
      setStatus('Homewood could not start: '+detail);
    }
    return () => {alive=false; world.current?.dispose();world.current=null;};
  },[]);
  function move(e: React.PointerEvent<HTMLDivElement>) {
    if(active.current!==e.pointerId) return;
    const r=e.currentTarget.getBoundingClientRect();
    let x=(e.clientX-r.left-r.width/2)/(r.width*.34), y=(e.clientY-r.top-r.height/2)/(r.height*.34);
    const length=Math.hypot(x,y);if(length>1){x/=length;y/=length;}
    world.current?.move(x,-y);
    if(stick.current)stick.current.style.transform='translate('+x*34+'px,'+y*34+'px)';
  }
  function stop(e: React.PointerEvent<HTMLDivElement>) {
    if(active.current!==e.pointerId)return;
    active.current=null;world.current?.move(0,0);
    if(stick.current)stick.current.style.transform='translate(0,0)';
  }
  return <main className={photo?'app photo':'app'}>
    <canvas ref={canvas} aria-label="Homewood 3D world" tabIndex={0}/>
    {!ready && <div className="loading"><h1>Homewood</h1><p role="alert">{status}</p><button onClick={()=>location.reload()}>Reload</button></div>}
    {ready && <>
      <header className="brand"><span className="mark">✦</span><div><h1>Homewood</h1><p>Build your own Homewood.</p></div></header>
      <div className="top-right"><div className="day"><span>☀</span><div><small>THE MEADOW</small><strong>{time}</strong></div></div><button aria-label="Controls" onClick={()=>setHelp(v=>!v)}>?</button></div>
      <div className="bottom-left"><div className="location"><small>YOUR LITTLE CORNER OF THE WORLD</small><strong>Willowbank</strong><span>{tip}</span></div><div className="joystick" role="group" aria-label="Touch movement" onPointerDown={e=>{if(active.current!==null)return;active.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);move(e);}} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}><div ref={stick} className="stick"/></div></div>
      <nav className="actions" aria-label="World controls"><button aria-label="Zoom in" onClick={()=>world.current?.zoom(-2)}>＋</button><button aria-label="Zoom out" onClick={()=>world.current?.zoom(2)}>−</button><button onClick={()=>world.current?.home()}>Home</button><button aria-pressed={sound} onClick={async()=>{try {const enabled=await world.current?.sound(!sound);setSound(!!enabled);}catch{setTip('Sound unavailable on this device');}}}>{sound?'Sound on':'Sound off'}</button><button onClick={()=>{setPhoto(true);setHelp(false);}}>View</button></nav>
      <footer>PRE-ALPHA · 0.2.0 <span> · Saved on this device</span></footer>
      {help && <section className="help"><div className="help-head"><h2>Make yourself at home.</h2><button onClick={()=>setHelp(false)} aria-label="Close controls">×</button></div><p>There is nothing you have to do here. Take a walk, look around, enjoy the meadow.</p><dl><dt>Move</dt><dd>WASD / arrow keys or touch joystick</dd><dt>Look around</dt><dd>Drag the world with mouse or touch</dd><dt>Zoom</dt><dd>Scroll, pinch or use + / −</dd><dt>Home</dt><dd>Return to the cottage</dd><dt>View</dt><dd>Hide interface for a peaceful view</dd></dl><p className="muted">Exploration prototype. Farming, fishing, building and residents are not implemented yet.</p></section>}
      {photo && <button className="exit-photo" onClick={()=>setPhoto(false)}>Return to game</button>}
    </>}
  </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
