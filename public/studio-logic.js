(function(root){
const filename=name=>/^[A-Za-z0-9_-]{1,60}\.sk$/.test(name);
function projectValid(p){return !!p&&typeof p.name==='string'&&p.name.trim().length>0&&p.name.length<=80&&Array.isArray(p.files)&&p.files.length>0&&p.files.length<=20&&new Set(p.files.map(f=>f?.name?.toLowerCase())).size===p.files.length&&p.files.every(f=>f&&filename(f.name)&&typeof f.source==='string'&&f.source.length<=100000)&&new TextEncoder().encode(p.files.map(f=>f.source).join('')).length<=200000;}
function advice(issue,source){const line=String(source).replace(/\r\n?/g,'\n').split('\n')[issue.line-1]||'',msg=issue.message||'';
 if(/missing its trailing colon/.test(msg))return {explanation:'Events, commands and functions introduce an indented section. Skript needs a colon at the end of the header.',replacement:line.trimEnd()+':'};
 if(/section without a trailing colon/.test(msg))return {explanation:'If this is a section, add a colon and indent the actions beneath it. Inline conditions may use different syntax.'};
 if(/Indentation mixes/.test(msg))return {explanation:'Skript uses indentation to decide which actions belong together. This fix converts leading tabs to four spaces; review the surrounding section.',replacement:line.replace(/^[\t ]+/,x=>x.replace(/\t/g,'    '))};
 if(/Unexpected indentation|does not match an enclosing/.test(msg))return {explanation:'Align this line with its sibling actions. Each nested section should use one consistent indentation level.'};
 if(/Unclosed quoted/.test(msg))return {explanation:'A message has an opening quote without its closing partner. Close the message before “to player”. Double quotes inside text are escaped as "".'};
 if(/Unpaired %/.test(msg))return {explanation:'Expressions in text need two percent signs, for example %player%. Write %% for one literal percent sign.'};
 if(/bracket|brace|Unclosed [({\[]/.test(msg))return {explanation:'Pair every opening character with its closing partner. Variables use {name}; expressions inside messages use %{name}%.'};
 if(/no indented body/.test(msg))return {explanation:'Add at least one action below the section and indent it. Use “stop” when the section should deliberately do nothing.'};
 if(/Can't understand|cannot understand/i.test(msg))return {explanation:'The real parser could not match this syntax. Check spelling, expression types, the tested versions, and whether the required optional add-on is selected.'};
 return {explanation:'Review the highlighted line and its surrounding section. Structural checks catch formatting mistakes; the test server checks actual Skript syntax. Gameplay still needs in-game testing.'};
}
function preview(source){const lines=String(source).split(/\r?\n/),commands=[],permissions=[];for(const line of lines){const c=line.match(/^\s*command\s+\/(.+):\s*$/);if(c)commands.push('/'+c[1]);const p=line.match(/^\s*permission:\s*(\S+)/);if(p)permissions.push(p[1]);for(const match of line.matchAll(/has permission "([^"]+)"/g))permissions.push(match[1]);}return {commands:[...new Set(commands)],permissions:[...new Set(permissions)]};}
function testVersions(selected={}){return {Minecraft:'26.3',Skript:'2.17.2',...(selected?.SkBee===true?{SkBee:'3.26.0'}:{}),...(selected?.['skript-reflect']===true?{'skript-reflect':'2.6.3'}:{})};}
const api={filename,projectValid,advice,preview,testVersions};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.StudioFeaturesLogic=api;
})(globalThis);
