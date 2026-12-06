export class MeadowAudio {
  private context: AudioContext | null=null;
  private gain: GainNode | null=null;
  async set(on:boolean){
    if(!on){if(this.context && this.gain){this.gain.gain.setTargetAtTime(0,this.context.currentTime,.15);}return false;}
    if(!this.context){
      const c=new AudioContext();this.context=c;
      const buffer=c.createBuffer(1,c.sampleRate*4,c.sampleRate);
      const a=buffer.getChannelData(0);let last=0;
      for(let i=0;i<a.length;i++){last=(last+.035*(Math.random()*2-1))/1.035;a[i]=last*3;}
      const source=c.createBufferSource();source.buffer=buffer;source.loop=true;
      const filter=c.createBiquadFilter();filter.type='lowpass';filter.frequency.value=520;
      const g=c.createGain();g.gain.value=0;this.gain=g;
      source.connect(filter).connect(g).connect(c.destination);source.start();
    }
    await this.context.resume();this.gain!.gain.setTargetAtTime(.15,this.context.currentTime,.2);return true;
  }
  dispose(){void this.context?.close();}
}
