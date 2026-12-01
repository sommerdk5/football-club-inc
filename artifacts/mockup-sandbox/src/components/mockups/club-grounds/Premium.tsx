import './_group.css';
import { Grounds } from './premium/_components_Grounds';
import { OfficeBuilding, officeHeight } from './premium/_components_OfficeArt';
import { OFFICES } from './premium/_game_offices';
import { plotBounds } from './premium/_game_grounds';
import fixture from './_fixture.json';

export function Premium() {
  return <div className="grounds-inspection">
    <h1>Club Grounds · Premium iteration</h1>
    <p>Real native graphics, synthetic purchased club. Static browser adapter: no saves, game ticks or payments. Native touch and performance still need an iPhone.</p>
    <Grounds game={fixture as any} onPitch={() => {}} onBuilding={() => {}} onOffice={() => {}} />
    <h1 style={{marginTop:18}}>Independent office assets</h1>
    <p>All eleven original modules at close range. The actual game only builds the offices your club owns.</p>
    <div style={{display:'grid',gridTemplateColumns:'repeat(2, minmax(0, 1fr))',gap:8,padding:'0 14px'}}>
      {OFFICES.map(o => {
        const w = o.key === 'headquarters' ? 5 : 3, d = o.key === 'headquarters' ? 5.6 : 2.6;
        const b = plotBounds(0,0,w,d,officeHeight(o.key)+14);
        return <figure key={o.key} style={{margin:0,background:'#D4E5C1',borderRadius:12,padding:8}}>
          <svg width="100%" height={104} viewBox={`${b.x-12} ${b.y-8} ${b.width+24} ${b.height+16}`}>
            <OfficeBuilding k={o.key} x={0} y={0} w={w} d={d} primary={fixture.club.primary} secondary={fixture.club.secondary} detail clk={{value:0}} />
          </svg>
          <figcaption style={{fontSize:11,fontWeight:650,textAlign:'center'}}>{o.name}</figcaption>
        </figure>;
      })}
    </div>
  </div>;
}
