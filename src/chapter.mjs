// No wallet metadata leaves the checkout screen through the dialogue API.
const $=id=>document.getElementById(id)
const keyName='bellwater.access.1'
function key(){
 let value=localStorage.getItem(keyName)
 if(!value){
   value=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('')
   localStorage.setItem(keyName,value)
 }
 return value
}
async function post(route,body={},token=null){
 const headers={'Content-Type':'application/json'}
 if(token)headers.Authorization='Bearer '+token
 const response=await fetch('/api/'+route,{method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(25000)})
 if(!response.ok)throw Error('Unavailable')
 return await response.json()
}
export async function ask(input){
 return post('talk',{...input,id:crypto.randomUUID(),consent:true},key())
}
export function setupChapter(start){
 const page=$('chapterDoor'),checkout=$('orderState'),actions=$('orderActions')
 let generation=0
 const button=(label,fn)=>{
   const b=document.createElement('button')
   b.textContent=label
   b.onclick=fn
   actions.append(b)
 }
 function status(text){checkout.textContent=text;actions.replaceChildren()}
 function offline(){status('Live dialogue is offline. The whole story can be played with written scenes. No payment is needed.')}
 async function run(route,credential){
   const ref=++generation
   status('Checking the chapter…')
   try{
     const token=credential||key()
     const reply=await post(route,{},token)
     if(ref!==generation||!page.open)return
     if(reply.state==='active'){
       if(credential)localStorage.setItem(keyName,credential)
       status('AI chapter ready · '+reply.turnsLeft+' turns left · $'+(reply.spent/1e6).toFixed(6)+' spent by the game'+(reply.held?' · Cost pending':''))
       const label=document.createElement('label'),optIn=document.createElement('input')
       optIn.type='checkbox'
       label.className='aiPermission'
       label.append(optIn,document.createTextNode('Allow musicians to decide on approach and after a rhythm reply. Overpay stores limited band facts with the order. Each decision can use one paid turn, up to $'+(reply.ceiling/1e6).toFixed(2)+' each.'))
       actions.append(label)
       button('Continue with Overpay',()=>{page.close();start(true,optIn.checked)})
       button('Copy private recovery code',async()=>{
         try{await navigator.clipboard.writeText(token);checkout.textContent='Private access copied. Keep this code safe. Anyone with it can use this chapter.'}
         catch{checkout.textContent='Clipboard unavailable. Continue on this device.'}
       })
       return
     }
     if(reply.state==='review'){
       status('Order needs review. Do not send another payment.')
       button('Check again',()=>run('status',token))
       return
     }
     status('Waiting for a shielded testnet payment and ten confirmations. Do not pay twice.')
     if(reply.invoice){
       const info=document.createElement('p')
       info.textContent='0.01 TAZ · No real value. Check the recipient and memo in your testnet wallet.'
       const code=document.createElement('textarea')
       code.readOnly=true;code.value=reply.invoice.uri;code.rows=3;code.setAttribute('aria-label','Testnet payment request')
       code.onfocus=()=>code.select()
       actions.append(info,code)
     }
     button('Check payment',()=>run('status',token))
     if(!reply.invoice)button('See the same request',()=>run('invoice',token))
   }catch{
     if(ref!==generation)return
     status('Could not confirm access. Keep your code and check again before paying.')
     button('Check again',()=>run(route,credential))
   }
 }
 function restore(){
   const input=document.createElement('input')
   input.type='password';input.maxLength=64;input.placeholder='Chapter recovery code';input.autocomplete='off'
   status('Use your private code to restore AI access. Band history stays on the original device.')
   actions.append(input)
   button('Restore access',()=>{if(/^[a-f0-9]{64}$/.test(input.value))run('status',input.value);else checkout.textContent='Enter the 64-character chapter code.'})
   input.focus()
 }
 $('story').onclick=async()=>{
   const ref=++generation
   page.showModal()
   status('Checking availability…')
   try{
     const state=await post('availability')
     if(ref!==generation||!page.open)return
     if(!state.enabled)return offline()
     status('Optional personal dialogue · 0.01 testnet TAZ, no real value. Up to 12 replies within a $0.12 inference budget. The provider stores submitted text and scene context with each order.')
     if(localStorage.getItem(keyName))button('Check my chapter',()=>run('status'))
     button('View testnet order',()=>run('invoice'))
     button('Restore with a code',restore)
   }catch{if(ref===generation)offline()}
 }
 $('chapterBack').onclick=()=>page.close()
 $('scripted').onclick=()=>{page.close();start(false)}
 page.onclose=()=>{generation++;actions.replaceChildren()}
}
