(async function(){
  const slot=document.querySelector('[data-sponsor-slot]');
  if(!slot)return;
  // Only a first-party configuration request. No advertising SDK, pixels,
  // editor access, click logging, refresh timer or third-party assets.
  try{
    const response=await fetch('/sponsor.json',{credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok)return;
    const campaign=SponsorPlacement.campaign(await response.json());
    if(!campaign)return;
    const label=document.createElement('span');label.className='sponsor-label';label.textContent='Advertisement';
    const content=document.createElement('div');content.className='sponsor-content';
    const link=document.createElement('a');link.textContent=campaign.name;link.href=campaign.url;
    link.target='_blank';link.rel='sponsored nofollow noopener noreferrer';link.referrerPolicy='no-referrer';
    const description=document.createElement('span');description.textContent=campaign.text;
    content.append(link,description);slot.replaceChildren(label,content);slot.hidden=false;
  }catch{ /* No configured/available sponsor means no placement or blank box. */ }
})();
