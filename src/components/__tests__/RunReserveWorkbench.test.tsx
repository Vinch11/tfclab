import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RunReserveWorkbench } from '../RunReserveWorkbench';
import { NolioTerrainProfile } from '../NolioTerrainProfile';
const invoke=vi.hoisted(()=>vi.fn());
vi.mock('@/integrations/supabase/client',()=>({supabase:{functions:{invoke}}}));
const refs=[{key:'RESERVEWRUNNING' as const,value:18.2,unit:'kJ',date:'2026-12-01'},{key:'PUISSANCECRITIQUERUNNING' as const,value:285,unit:'W',date:'2026-12-01'}];
describe('réserves dans les entrées coach',()=>{
  beforeEach(()=>{invoke.mockReset();});
  it('fait sélectionner puis préremplir une réserve Nolio présente sans courbe de records',async()=>{
    invoke.mockImplementation(async (_name,{body}) => {
      if(body.action==='catalogues')return {data:{complete:true,athletes:[{id:'usr_a',name:'A',has_api_access:true}]}};
      if(body.action==='athlete_targets')return {data:{targets:[{key:'RESERVEWRUNNING',value:18200,unit:'J',date:new Date().toISOString().slice(0,10),status:'set'}]}};
      return {data:{...body,complete:true,metrics:[],records:[]}};
    });
    const apply=vi.fn();
    render(<NolioTerrainProfile athleteName="A" current={{}} onApply={apply} initialOpen/>);
    await waitFor(()=>expect(screen.getByLabelText('Athlète Nolio')).toHaveValue('usr_a'));
    fireEvent.click(screen.getByLabelText(/Je confirme/));fireEvent.click(screen.getByRole('button',{name:'Analyser le profil'}));
    fireEvent.click(await screen.findByRole('checkbox',{name:/Réserve W′ course/}));
    fireEvent.click(screen.getByRole('button',{name:/Préremplir 1 repère/}));
    expect(apply.mock.calls[0][2]).toEqual(new Set(['RESERVEWRUNNING']));
  });
  it('calcule les blocs planifiés et les tours réels du bon sportif et de la bonne discipline',async()=>{
    invoke.mockImplementation(async (_name,{body})=>{
      expect(body.athlete).toBe('usr_a');
      if(body.action==='test_sessions') return {data:{complete:true,sessions:[{id:'trn_run',sportBase:'running',name:'Piste',date:'2026-12-01'},{id:'trn_bike',sportBase:'cycling',name:'Vélo',date:'2026-11-30'}]}};
      expect(body.training).toBe('trn_run');
      return body.action==='test_session'?{data:{laps:[{duration:60,stats:{watts_avg:{value:385}}},{duration:60,stats:{watts_avg:{value:285}}}]}}:{data:{available:false}};
    });
    render(<RunReserveWorkbench references={refs} metrics={{}} athlete="usr_a"/>);
    fireEvent.click(screen.getByRole('button',{name:'W′ · puissance course'}));
    fireEvent.change(screen.getByLabelText(/Répétitions/),{target:{value:'1'}});
    fireEvent.change(screen.getByLabelText(/Intensité de l’effort/),{target:{value:'335'}});
    expect(screen.getByText(/minimum 12,2 kJ/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Ajouter un bloc'}));
    expect(screen.getByRole('button',{name:'Bloc 2'})).toHaveAttribute('aria-pressed','true');
    fireEvent.click(screen.getByRole('button',{name:'Analyser une séance Nolio'}));
    fireEvent.click(screen.getByRole('button',{name:'Lister les courses réalisées'}));
    fireEvent.change(await screen.findByLabelText('Course réalisée'),{target:{value:'trn_run'}});
    expect(screen.queryByRole('option',{name:/Vélo/})).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Lire la séance'}));
    expect(await screen.findByText(/minimum 12,2 kJ/)).toBeInTheDocument();
  });
});
