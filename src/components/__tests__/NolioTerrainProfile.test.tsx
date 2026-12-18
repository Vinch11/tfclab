import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe,it,expect,vi,beforeEach } from 'vitest';
import { NolioTerrainProfile } from '../NolioTerrainProfile';
const invoke=vi.hoisted(()=>vi.fn());
vi.mock('@/integrations/supabase/client',()=>({supabase:{functions:{invoke}}}));
describe('Nolio terrain optional UI',()=>{
 beforeEach(()=>{invoke.mockReset();});
 it('does not make a read or import before explicit action; existing values are protected',async()=>{
  invoke.mockImplementation(async (_name,{body}) => body.action==='catalogues'?{data:{complete:true,athletes:[{id:'usr_a',name:'Athlète Démo',has_api_access:true}]},error:null}:{data:{complete:true,athlete:body.athlete,from:body.from,to:body.to,metrics:[{key:'POIDS',unit:'kg',restricted:false,values:[{value:63,date:body.to,source:'nolio'}]},{key:'FTP',unit:'W',restricted:false,values:[{value:170,date:body.to,source:'nolio'}]}],records:[]},error:null});
  const apply=vi.fn();
  render(<NolioTerrainProfile athleteName="Athlète Démo" current={{ftp:'180'}} onApply={apply}/>);
  expect(invoke).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button',{name:/Profil de départ Nolio/}));
  await waitFor(()=>expect((screen.getByLabelText('Athlète Nolio') as HTMLSelectElement).value).toBe('usr_a'));
  expect(screen.getByRole('button',{name:'Analyser le profil'})).toBeDisabled();
  fireEvent.click(screen.getByRole('checkbox',{name:/Je confirme/}));
  fireEvent.click(screen.getByRole('button',{name:'Analyser le profil'}));
  await screen.findByText('63');
  expect(screen.getByRole('checkbox',{name:'FTP déclarée'})).toBeDisabled();
  expect(apply).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('checkbox',{name:'Poids'}));
  fireEvent.click(screen.getByRole('button',{name:/Préremplir 1 repère/}));
  expect(apply).toHaveBeenCalledOnce();
  expect(apply.mock.calls[0][2]).toEqual(new Set(['weight_kg']));
 });
});
