import './_group.css';
import { Grounds } from './current/_components_Grounds';
import fixture from './_fixture.json';

export function Current() {
  return <div className="grounds-inspection">
    <h1>Club Grounds · Current</h1>
    <p>Extracted native graphics, synthetic purchased club. Static browser adapter, not an iPhone or purchase test.</p>
    <Grounds game={fixture as any} onPitch={() => {}} onBuilding={() => {}} onOffice={() => {}} />
  </div>;
}
