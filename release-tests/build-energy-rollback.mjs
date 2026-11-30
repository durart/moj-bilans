// Build only in an empty temporary directory. Never publish or modify main.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
export const baseline='a58071ce47cdbe7d56993265aa529f265635573b';
export function buildRollback(destination,source=process.cwd()){
  if(readdirSync(destination).length)throw Error('Rollback destination must be empty');
  const archive=join(destination,'baseline.tar');
  execFileSync('git',['archive','--output',archive,baseline],{cwd:source});
  execFileSync('tar',['-xf',archive,'-C',destination]);
  for(const path of ['domain/energy-balance.js','domain/diary-state.js','domain/diary-format.js','backup-validation.js'])
    writeFileSync(join(destination,path),readFileSync(join(source,path)));
  const path=join(destination,'app.js');
  let app=readFileSync(path,'utf8');
  function replace(a,b){if(!app.includes(a))throw Error('Missing baseline anchor');app=app.replace(a,b);}
  replace('      change(draft);','      change(draft);\n      globalThis.MojBilansEnergy.invalidateConfirmations(previous, draft);');
  replace('      globalThis.MojBilansBackup.serialize(globalThis.MojBilansDiaryFormat.snapshot(restored));','      if (payload.dayConfirmations !== undefined) restored.dayConfirmations = [...payload.dayConfirmations];\n      else delete restored.dayConfirmations;\n      globalThis.MojBilansBackup.serialize(globalThis.MojBilansDiaryFormat.snapshot(restored));');
  replace("' Zostanie utworzony osobny punkt bezpieczeństwa. Kontynuować?'","' Starsza kopia bez potwierdzeń przywróci dni jako niepotwierdzone. Zostanie utworzony osobny punkt bezpieczeństwa. Kontynuować?'");
  writeFileSync(path,app);
  const worker=join(destination,'sw.js');
  writeFileSync(worker,readFileSync(worker,'utf8').replace('v321-data-integrity-7','v321-energy-rollback-1'));
}
