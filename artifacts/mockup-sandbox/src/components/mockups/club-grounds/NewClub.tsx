import './_group.css';
import { Grounds } from './premium/_components_Grounds';
import fixture from './_new-fixture.json';

export function NewClub() {
  return <div className="grounds-inspection">
    <h1>Club Grounds · New club</h1>
    <p>Small-phone graphics check. Synthetic new club: one purchased field, no stadium and no offices. Browser-only adapter.</p>
    <Grounds game={fixture as any} onPitch={() => {}} onBuilding={() => {}} onOffice={() => {}} />
  </div>;
}
