(function(root){
function check(source){const issues=[],lines=String(source).replace(/\r\n?/g,'\n').split('\n');
 const add=(line,severity,message)=>issues.push({line,severity,message});
 if(!String(source).trim())return {issues:[{line:1,severity:'warning',message:'Paste or load a Skript to check.'}],lines:0};
 if(String(source).length>100000||lines.length>2500)return {issues:[{line:1,severity:'error',message:'Check up to 100,000 characters or 2,500 lines at a time.'}],lines:lines.length};
 const levels=[0];let previous=null,seenTabs=false,seenSpaces=false,multiline=false,multilineStart=0;const brackets=[];
 for(let index=0;index<lines.length;index++){
  const raw=lines[index],line=index+1;
  if(raw.includes('"""')){const count=(raw.match(/"""/g)||[]).length;if(count%2){multiline=!multiline;if(multiline)multilineStart=line;}add(line,'warning','Multiline string syntax is not validated by this structural checker.');continue;}
  if(multiline)continue;
  let quoted=false,masked='',text='',quoteStart=0;
  for(let i=0;i<raw.length;i++){
   const ch=raw[i];
   if(ch==='"'){
    if(quoted&&raw[i+1]==='"'){text+='""';masked+='  ';i++;continue;}
    quoted=!quoted;if(quoted){quoteStart=i;text='';}else{const percent=text.replace(/%%/g,'').match(/%/g)||[];if(percent.length%2)add(line,'error','Unpaired % in a string. Close the expression or use %% for a literal percent.');}
    masked+=' ';continue;
   }
   if(quoted){text+=ch;masked+=' ';continue;}
   if(ch==='#')break;
   masked+=ch;
   if('({['.includes(ch))brackets.push({char:ch,line});
   if(')}]'.includes(ch)){
    const expected={')':'(',']':'[','}':'{'}[ch],last=brackets.at(-1);
    if(last?.char===expected)brackets.pop();else add(line,'error','Unexpected closing '+ch+'. Check matching brackets or variable braces.');
   }
  }
  if(quoted)add(line,'error','Unclosed quoted string starting at column '+(quoteStart+1)+'. Skript escapes quotes with "".');
  if(!raw.trim()||raw.trimStart().startsWith('#'))continue;
  const indent=raw.match(/^[ \t]*/)[0],width=indent.replace(/\t/g,'    ').length;
  seenTabs||=indent.includes('\t');seenSpaces||=indent.includes(' ');
  if(indent.includes('\t')&&indent.includes(' '))add(line,'error','Indentation mixes tabs and spaces on the same line.');
  if(width>levels.at(-1)){
   if(!previous||!previous.opens)add(line,'error','Unexpected indentation. The preceding section must end with a colon.');
   levels.push(width);
  }else if(width<levels.at(-1)){
   while(levels.length>1&&width<levels.at(-1))levels.pop();
   if(width!==levels.at(-1)){add(line,'error','This indentation does not match an enclosing section.');levels.push(width);}
  }
  if(previous?.opens&&width<=previous.width)add(previous.line,'warning','This section has no indented body.');
  const structural=masked.trim(),opens=structural.endsWith(':');
  if(/^(?:if|else\s+if|else|loop|while)\b/.test(structural)&&!opens&&!/\bthen\b/.test(structural))add(line,'warning','This looks like a section without a trailing colon. Check its syntax.');
  if(width===0&&/^(?:on\s+|command\s+\/|function\s+|options\s*$|variables\s*$|aliases\s*$|import\s*$)/.test(structural)&&!opens)add(line,'error','This top-level section is missing its trailing colon.');
  if(width===0&&/^(?:send|broadcast|give|wait|heal|set|add|remove|delete|stop)\b/.test(structural))add(line,'warning','This action appears outside an event, command, or function.');
  previous={width,opens,line};
 }
 if(previous?.opens)add(previous.line,'warning','This section has no indented body.');
 if(seenTabs&&seenSpaces&&!issues.some(i=>i.message.startsWith('Indentation mixes')))add(1,'warning','The script uses both tab and space indentation. Use one style consistently.');
 if(multiline)add(multilineStart,'warning','A multiline string may be unclosed; verify it on the server.');
 for(const b of brackets)add(b.line,'error','Unclosed '+b.char+'. Check matching brackets or variable braces.');
 issues.sort((a,b)=>a.line-b.line||(a.severity==='error'?-1:1));return {issues,lines:lines.length};
}
const api={check};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.StudioTesterLogic=api;
})(globalThis);
