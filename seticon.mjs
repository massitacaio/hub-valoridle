import * as ResEdit from 'resedit';
import * as PE from 'pe-library';
import fs from 'fs';
const [exe, ico] = process.argv.slice(2);
const data = fs.readFileSync(exe);
const exeObj = PE.NtExecutable.from(data, { ignoreCert: true });
const res = PE.NtExecutableResource.from(exeObj);
const iconFile = ResEdit.Data.IconFile.from(fs.readFileSync(ico));
const groups = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
const id = groups.length ? groups[0].id : 1;
const lang = groups.length ? groups[0].lang : 1033;
ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, id, lang, iconFile.icons.map(i => i.data));
const vers = ResEdit.Resource.VersionInfo.fromEntries(res.entries);
for (const v of vers) {
  for (const l of v.getAllLanguagesForStringValues()) {
    v.setStringValues(l, {
      FileDescription: 'Hub ValorIdle', ProductName: 'Hub ValorIdle',
      InternalName: 'Hub ValorIdle', OriginalFilename: 'Hub ValorIdle.exe',
      CompanyName: 'massitacaio', LegalCopyright: ''
    });
  }
  v.setFileVersion(1, 0, 0, 0); v.setProductVersion(1, 0, 0, 0);
  v.outputToResourceEntries(res.entries);
}
res.outputResource(exeObj);
fs.writeFileSync(exe, Buffer.from(exeObj.generate()));
console.log('ok', groups.length, vers.length);
