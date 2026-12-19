(function(root){
const allowed=['Skript','SkBee','skript-reflect'];
function version(s){const m=String(s||'').trim().match(/^v?(\d+)\.(\d+)(?:\.(\d+))?\+?$/i);return m?[Number(m[1]),Number(m[2]),Number(m[3]||0)]:null;}
function compare(a,b){const x=version(a),y=version(b);if(!x||!y)return null;for(let i=0;i<3;i++){if(x[i]!==y[i])return x[i]<y[i]?-1:1;}return 0;}
const releases={Skript:{version:'2.17.2',minecraftMin:'1.21.5',minecraftMax:'26.3',platform:'Paper',source:'https://github.com/SkriptLang/Skript/releases/tag/2.17.2'},SkBee:{version:'3.26.0',skriptMin:'2.15.0',minecraftMin:'26.1',source:'https://github.com/ShaneBeee/SkBee/releases/tag/3.26.0'},'skript-reflect':{version:'2.6.3',skriptMin:'2.14',source:'https://github.com/SkriptLang/skript-reflect/blob/v2.6.3/README.md'}};
function isSelected(addon,profile={}){return addon==='Skript'||profile.selectedAddons?.[addon]===true;}
function assess(entry,profile={}){const problems=[],notes=[];
 if(!isSelected(entry.addon,profile))return {status:'optional',label:'Optional add-on · not selected',problems:[],notes:[]};
 const selected=profile[entry.addon]||'',minimum=entry.sourceSince||entry.since;let checked=false;
 if(entry.removed){if(!entry.removedSince||!selected||compare(selected,entry.removedSince)===null||compare(selected,entry.removedSince)>=0)problems.push('Marked as removed'+(entry.removedSince?' since '+entry.removedSince:''));else notes.push('Historical syntax: removed in '+entry.removedSince);}
 if(entry.kind==='guide')notes.push('Guide from skript-reflect '+entry.snapshotVersion+'; individual examples may have additional requirements.');
 if(minimum&&selected){const c=compare(selected,minimum);if(c===null)notes.push('Version-specific syntax changes: read the full version notes.');else{checked=true;if(c<0)problems.push(entry.addon+' '+selected+' is older than documented '+minimum);}}
 else if(!minimum)notes.push('No per-entry minimum version is documented.');else notes.push('Set your '+entry.addon+' version to compare.');
 if(entry.minecraft){if(profile.Minecraft){const c=compare(profile.Minecraft,entry.minecraft);if(c===null)notes.push('Minecraft requirements need manual review: '+entry.minecraft);else{checked=true;if(c<0)problems.push('Requires Minecraft '+entry.minecraft+' or newer');}}else notes.push('Minecraft requirement: '+entry.minecraft);}
 if(entry.requiredPlugins?.length)problems.push('Additional plugin required: '+entry.requiredPlugins.map(p=>typeof p==='string'?p:p.name||'Unspecified plugin').join(', ')+'. Not included in this catalog’s supported set.');
 // Release-wide requirements apply only to the exact release checked, not every historical version.
 const release=releases[entry.addon];if(release&&compare(selected,release.version)===0){
  if(release.skriptMin){if(!profile.Skript)notes.push(entry.addon+' '+release.version+' requires Skript '+release.skriptMin+' or newer.');else if(compare(profile.Skript,release.skriptMin)===null)notes.push('Check the selected Skript version against the release requirements.');else if(compare(profile.Skript,release.skriptMin)<0)problems.push(entry.addon+' '+release.version+' requires Skript '+release.skriptMin+' or newer.');}
  if(release.minecraftMin){if(!profile.Minecraft)notes.push('This release requires Minecraft '+release.minecraftMin+' or newer.');else if(compare(profile.Minecraft,release.minecraftMin)===null)notes.push('Check the selected Minecraft version against the release requirements.');else if(compare(profile.Minecraft,release.minecraftMin)<0)problems.push('This release requires Minecraft '+release.minecraftMin+' or newer.');}
  if(release.minecraftMax&&profile.Minecraft&&compare(profile.Minecraft,release.minecraftMax)>0)problems.push('This release documents support only through Minecraft '+release.minecraftMax+'.');
  if(release.platform)notes.push('This release supports '+release.platform+' servers.');
 }
 if(entry.examples?.length)notes.push('Examples are from '+entry.addon+' '+entry.snapshotVersion+' source; newer syntax variants may need that release.');
 const uncertain=notes.some(n=>!/^(Examples are from|This release supports)/.test(n));return {status:problems.length?'mismatch':checked&&!uncertain?'minimum':'review',label:problems.length?'Known mismatch':checked&&!uncertain?'Documented minimum met':'Needs version review',problems,notes};
}
const api={allowed,version,compare,releases,isSelected,assess};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.StudioDocsLogic=api;
})(globalThis);
