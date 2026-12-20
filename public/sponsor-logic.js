(function(root){
  function campaign(value){
    if(!value||value.enabled!==true||typeof value.name!=='string'||typeof value.text!=='string'||typeof value.url!=='string')return null;
    const name=value.name.trim(),text=value.text.trim();
    if(!name||name.length>60||!text||text.length>160||value.url.length>2000)return null;
    let url;try{url=new URL(value.url);}catch{return null;}
    if(url.protocol!=='https:'||url.username||url.password||!url.hostname)return null;
    return {name,text,url:url.href};
  }
  const api={campaign};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SponsorPlacement=api;
})(globalThis);
