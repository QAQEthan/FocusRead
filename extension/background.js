browser.action.onClicked.addListener(async tab => {
  try {
    await browser.scripting.executeScript({target:{tabId:tab.id}, files:['reader.js']});
    await browser.action.setBadgeText({tabId:tab.id,text:''});
  } catch (error) {
    console.warn('FocusRead: 无法访问此页面',error);
    await browser.action.setBadgeText({tabId:tab.id,text:'!'});
  }
});

// Serialize updates from separate tabs. Only numeric deltas leave the reader.
let queue=Promise.resolve();
browser.runtime.onMessage.addListener(msg=>{
  if(msg?.type!=='reading')return;
  const task=queue.then(async()=>{
    const {totals={chars:0,ms:0}}=await browser.storage.local.get('totals');
    const next={chars:totals.chars+msg.chars,ms:totals.ms+msg.ms};
    if(msg.chars||msg.ms)await browser.storage.local.set({totals:next});
    return next;
  });
  queue=task.catch(()=>{});
  return task;
});
