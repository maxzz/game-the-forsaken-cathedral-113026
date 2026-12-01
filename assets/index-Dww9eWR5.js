(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var e=1e3,t=[{id:1,name:`Strike`,tier:1,kind:`strike`,summary:`Die as damage.`},{id:2,name:`Guard`,tier:1,kind:`guard`,summary:`Die as block.`},{id:3,name:`Hymn`,tier:4,kind:`hymn`,summary:`Recover 3.`},{id:5,name:`Reckless`,tier:5,kind:`reckless`,summary:`Hit +4, lose 4.`},{id:4,name:`Judgment`,tier:6,kind:`judgment`,summary:`Deal 10.`}];function n(e){let n=t.find(t=>t.id===e);if(!n)throw Error(`Unknown action ${e}`);return n}function r(e){return 22+Math.max(0,e-1)*10}var i=[`Moonlight falls through the broken rose. The warden of the nave does not kneel.`,`Roll, queue what you will do, and lock it. A locked queue cannot be unsaid.`,`The host confirms the order. Then each blow lands, one at a time.`],a=[`The warden sinks. For a moment the nave belongs to the living.`],o=[`The party has fallen. How defeat works was left open; this prototype ends the campaign here.`],s={dialogue:`Dialogue sits over the nave. Continue, or the host may skip.`,roll:`Roll the dice. The warden prepares where everyone can see it.`,plan:`Queue the active acolyte, then lock. A lock cannot be undone.`,confirm:`The host confirms this round’s order. The preparation stays visible.`,resolve:`One action at a time. The warden’s primary action leads its own.`,results:`The encounter is over.`,ending:`The campaign ends here.`};function c(e,t){let n=e.players.find(e=>e.id===t);if(!n)throw Error(`Missing player ${t}`);return n}function l(e){return e.players.find(e=>e.isHost)??c(e,e.players[0]?.id??1)}function u(e){return e.players.filter(e=>e.hp>0)}function d(e){return e.activePlayerId==null?null:e.players.find(t=>t.id===e.activePlayerId)??null}function f(e,t,n){return{...e,players:e.players.map(e=>e.id===t?n(e):e)}}function p(e,t){return{...e,warden:t(e.warden)}}function m(e,t){return{...e,log:[...e.log,t]}}function h(e,t,n){let r=Math.min(Math.max(t,0),Math.max(n,0)),i=Math.max(n,0)-r;return{hp:Math.max(0,e-i),block:Math.max(t,0)-r,dealt:i,absorbed:r}}function g(e){let t=[];for(let n of e.turnOrder){let r=c(e,n);if(!(r.hp<=0))for(let e of r.queue)t.push({kind:`player`,playerId:n,actionId:e.actionId,name:e.name,face:e.face})}for(let n of e.opponentPlan?.cards??[])t.push({kind:`opponent`,cardId:n.cardId,cardName:n.name,face:n.face,targetId:n.targetId,primary:n.primary,damage:n.damage});return t.push({kind:`end-round`}),t}function _(e,t){if(t.kind===`end-round`)return`Guard fades`;if(t.kind===`player`)return`${c(e,t.playerId).name} · ${t.name} · die ${t.face}`;let n=e.players.find(e=>e.id===t.targetId);return`${t.primary?`Primary · `:``}Warden · ${t.cardName} · ${t.damage} · ${n?.name??`nobody`}`}function ee(e){return e.warden.hp<=0?`victory`:e.players.every(e=>e.hp<=0)?`defeat`:null}function te(e){return e.warden.hp<=0&&e.players.every(e=>e.hp<=0)}function ne(e,t,n){return t.kind===`end-round`?e:t.kind===`opponent`?ae(e,t,n):v(e,t)}function v(e,t){let r=c(e,t.playerId),i=n(t.actionId);if(r.hp<=0)return m(e,`${r.name} has fallen. ${i.name} is skipped.`);if((i.kind===`strike`||i.kind===`judgment`||i.kind===`reckless`)&&e.warden.hp<=0)return oe(e,r,`${i.name} is invalidated: the warden has already fallen.`);switch(i.kind){case`strike`:return y(e,r,t.face);case`guard`:return b(e,r,t.face);case`hymn`:return x(e,r,t.face);case`judgment`:return re(e,r,t.face);case`reckless`:return ie(e,r,t.face)}}function y(e,t,n){let r=e.warden.hp,i=h(e.warden.hp,e.warden.block,n);return m({...p(e,e=>({...e,hp:i.hp,block:i.block})),lastHitId:C(e.warden.id,i)},`${t.name} spends ${n} on Strike. The warden takes ${i.dealt}${S(i)}. ${r} → ${i.hp}.`)}function b(e,t,n){let r=t.block+n;return m(f(e,t.id,e=>({...e,block:r})),`${t.name} spends ${n} on Guard. Block is now ${r}.`)}function x(e,t,n){let r=Math.min(3,t.maxHp-t.hp);if(r<=0)return m(e,`${t.name} spends ${n} on Hymn, already unwounded.`);let i=t.hp+r;return m(f(e,t.id,e=>({...e,hp:i})),`${t.name} spends ${n} on Hymn and recovers ${r}. ${t.hp} → ${i}.`)}function re(e,t,n){let r=e.warden.hp,i=h(e.warden.hp,e.warden.block,10);return m({...p(e,e=>({...e,hp:i.hp,block:i.block})),lastHitId:C(e.warden.id,i)},`${t.name} spends ${n} on Judgment for 10. The warden takes ${i.dealt}${S(i)}. ${r} → ${i.hp}.`)}function ie(e,t,n){let r=n+4,i=e.warden.hp,a=h(e.warden.hp,e.warden.block,r),o=p(e,e=>({...e,hp:a.hp,block:a.block})),s=h(t.hp,0,4);o=f(o,t.id,e=>({...e,hp:s.hp}));let c=a.dealt>0?e.warden.id:s.dealt>0?t.id:e.lastHitId;return m({...o,lastHitId:c},`${t.name} spends ${n} on Reckless for ${r} and suffers ${s.dealt}. The warden takes ${a.dealt}${S(a)}. ${i} → ${a.hp}. ${t.name} is at ${s.hp}.`)}function ae(e,t,n){let r=c(e,t.targetId),i=r,a=!1;if(r.hp<=0){let r=u(e);if(r.length===0)return m(e,`${t.cardName} is invalidated: nobody remains.`);let o=r[Math.min(r.length-1,Math.floor(n.next()*r.length))];if(!o)return m(e,`${t.cardName} is invalidated: nobody remains.`);i=o,a=!0}let o=i.hp,s=h(i.hp,i.block,t.damage),l=f(e,i.id,e=>({...e,hp:s.hp,block:s.block})),d=t.primary?`Primary `:``,p=a?`${t.cardName} was aimed at ${r.name}, who has fallen. Fallback: it retargets ${i.name}. `:``;return m({...l,lastHitId:C(i.id,s)},`${p}${d}${t.cardName} for ${t.damage} hits ${i.name} for ${s.dealt}${S(s)}. ${o} → ${s.hp}.`)}function S(e){return e.absorbed>0?` (${e.absorbed} blocked)`:``}function C(e,t){return t.dealt>0||t.absorbed>0?e:null}function oe(e,t,n){let r=t.block+1;return m(f(e,t.id,e=>({...e,block:r})),`${n} Fallback: Brace. ${t.name} gains 1 block (${r}).`)}function se(e){return 1+Math.floor(e.next()*6)}function w(e,t){return Array.from({length:t},()=>se(e))}function ce(e){return 1+Math.floor(e.next()*3)}function le(e,t){let n=u(e);if(n.length===0)throw Error(`The warden prepared with nobody left to face`);let r=w(t,ce(t)),i=r.length>=2;return{faces:r,unused:i?r[r.length-1]??null:null,cards:(i?r.slice(0,-1):r).map((e,r)=>{let i=r===0,a=i&&e>=4,o=Math.min(n.length-1,Math.floor(t.next()*n.length)),s=n[o];if(!s)throw Error(`The warden prepared without a target`);return{cardId:a?102:101,name:a?`Crush`:`Smite`,face:e,targetId:s.id,primary:i,damage:a?e+3:e}})}}function ue(e,t){let n=[`The warden rolls ${t.faces.join(`, `)}.`];t.unused!=null&&n.push(`The last die, ${t.unused}, is held as the warden's own guard.`);for(let r of t.cards){let t=e.players.find(e=>e.id===r.targetId),i=r.primary?`Primary`:`Follow-up`;n.push(`${i}: ${r.name} for ${r.damage} at ${t?.name??`nobody`}.`)}return n}function de(e,t){let n=e.replace(/\s+/g,` `).trim().slice(0,24);return n.length>0?n:`Acolyte ${t+1}`}function T(e){let t=e.slice(0,4).map((e,t)=>de(e,t));return t.length>0?t:[`Acolyte 1`]}function E(e,t,n){let r=t+n;if(t<0||r<0||t>=e.length||r>=e.length)return[...e];let i=[...e],[a]=i.splice(t,1);return a==null?[...e]:(i.splice(r,0,a),i)}function D(e,t){return e.map((e,n)=>({id:n+1,name:e,isHost:n===0,hp:t,maxHp:t,block:0,dice:[],queue:[],queueLocked:!1}))}function O(t){let n=D(t,18),i=r(n.length);return{round:1,phase:`dialogue`,players:n,warden:{id:100,name:`Warden`,hp:i,maxHp:i,block:0},turnOrder:n.map(e=>e.id),activePlayerId:null,pendingActionId:null,opponentPlan:null,steps:[],stepIndex:0,log:[],dialogueKind:`intro`,dialogueIndex:0,result:null,nextDieId:e,lastHitId:null}}function k(e){return e.dialogueKind===`victory`?a:e.dialogueKind===`defeat`?o:i}function A(e){if(e.phase!==`dialogue`)return e;let t=k(e);return e.dialogueIndex<t.length-1?{...e,dialogueIndex:e.dialogueIndex+1}:H(e)}function j(e){return e.phase===`dialogue`?H(m(e,`${l(e).name} skips the dialogue.`)):e}function M(e,t){if(e.phase!==`roll`)return e;let n=e.turnOrder.filter(t=>c(e,t).hp>0);if(n.length===0)return U(e,`defeat`);let r=e.nextDieId,i=[],a=new Map;for(let e of n){let n=w(t,2),o=n.map(e=>{let t={id:r,face:e,spent:!1};return r+=1,t});a.set(e,o),i.push({id:e,faces:n})}let o={...e,players:e.players.map(e=>{let t=a.get(e.id);return t?{...e,dice:t,queue:[],queueLocked:!1,block:0}:{...e,dice:[],queue:[],queueLocked:!0,block:0}}),turnOrder:n,nextDieId:r,warden:{...e.warden,block:0},opponentPlan:null,steps:[],stepIndex:0,pendingActionId:null,activePlayerId:n[0]??null,lastHitId:null},s=le(o,t);o={...o,opponentPlan:s,warden:{...o.warden,block:s.unused??0},phase:`plan`};let l=m(o,`Round ${o.round}. The nave draws breath.`);for(let e of i)l=m(l,`${c(l,e.id).name} rolls ${e.faces.join(`, `)}.`);for(let e of ue(l,s))l=m(l,e);return l}function N(e,t){if(e.phase!==`plan`)return e;let r=d(e);if(!r)return e;if(r.queueLocked)return m(e,`${r.name}'s queue is locked.`);let i=n(t);return e.pendingActionId===i.id?{...e,pendingActionId:null}:{...e,pendingActionId:i.id}}function P(e,t){if(e.phase!==`plan`)return e;let r=d(e);if(!r)return e;if(r.queueLocked)return m(e,`${r.name}'s queue is locked.`);if(e.pendingActionId==null)return m(e,`Choose an action, then a die.`);let i=n(e.pendingActionId),a=r.dice.find(e=>e.id===t);return a?a.spent?m(e,`That die is already in the queue.`):a.face<i.tier?m(e,`${i.name} needs a die of ${i.tier} or higher. This die shows ${a.face}.`):f({...e,pendingActionId:null},r.id,e=>({...e,dice:e.dice.map(e=>e.id===a.id?{...e,spent:!0}:e),queue:[...e.queue,{actionId:i.id,name:i.name,face:a.face,dieId:a.id}]})):m(e,`That die belongs to someone else.`)}function F(e,t,n){if(e.phase!==`plan`)return e;let r=d(e);if(!r)return e;if(r.queueLocked)return m(e,`${r.name}'s queue is locked.`);let i=t+n;if(t<0||i<0||t>=r.queue.length||i>=r.queue.length)return e;let a=[...r.queue],[o]=a.splice(t,1);return o?(a.splice(i,0,o),f(e,r.id,e=>({...e,queue:a}))):e}function I(e){if(e.phase!==`plan`)return e;let t=d(e);if(!t||t.queueLocked)return e;let n=t.dice.filter(e=>!e.spent).length,r=f({...e,pendingActionId:null},t.id,e=>({...e,queueLocked:!0})),i=fe(r,t.id),a=n>0?` ${n} unspent ${n===1?`die is`:`dice are`} lost.`:``;return i?m({...r,activePlayerId:i.id},`${t.name} locks the queue.${a} ${i.name} plans next.`):m({...r,activePlayerId:null,phase:`confirm`},`${t.name} locks the queue.${a} The host may confirm the order.`)}function L(e,t,n){if(e.phase!==`confirm`)return e;let r=t+n;if(t<0||r<0||t>=e.turnOrder.length||r>=e.turnOrder.length)return e;let i=[...e.turnOrder],[a]=i.splice(t,1);return a==null?e:(i.splice(r,0,a),{...e,turnOrder:i})}function R(e){if(e.phase!==`confirm`)return e;let t=e.turnOrder.map(t=>c(e,t).name).join(`, `);return m({...e,phase:`resolve`,steps:g(e),stepIndex:0},`${l(e).name} confirms the order: ${t}.`)}function z(e,t){if(e.phase!==`resolve`)return e;let n=e.steps[e.stepIndex];if(!n)return e;if(n.kind===`end-round`)return V(e);let r=ne(e,n,t),i=ee(r);return i?U(r,i):{...r,stepIndex:e.stepIndex+1}}function B(e,t){let n=e;for(let e=0;n.phase===`resolve`&&e<40;e+=1)n=z(n,t);return n}function V(e){return m({...e,players:e.players.map(e=>({...e,block:0})),warden:{...e.warden,block:0},phase:`roll`,round:e.round+1,steps:[],stepIndex:0,opponentPlan:null,pendingActionId:null,activePlayerId:null,lastHitId:null},`Guard fades. The round ends.`)}function H(e){if(e.dialogueKind===`intro`)return{...e,phase:`roll`,dialogueKind:null,dialogueIndex:0};let t=e.result?.kind===`defeat`?`ending`:`results`;return{...e,phase:t}}function U(e,t){let n=te(e),r=n?`The last blow takes both sides. Victory takes precedence.`:t===`victory`?`The warden falls.`:`The party has fallen.`,i=t;return m({...e,phase:`dialogue`,result:{kind:t,simultaneous:n,rounds:e.round},dialogueKind:i,dialogueIndex:0,pendingActionId:null,activePlayerId:null},r)}function fe(e,t){let n=e.turnOrder.indexOf(t);for(let t=1;t<=e.turnOrder.length;t+=1){let r=e.turnOrder[(n+t)%e.turnOrder.length];if(r==null)continue;let i=e.players.find(e=>e.id===r);if(i&&i.hp>0&&!i.queueLocked)return i}return null}var pe={next:()=>Math.random()};function me(){return{screen:`roster`,names:[`Acolyte`]}}function he(e,t,n=pe){switch(t.type){case`add-player`:return ge(e,t.names);case`remove-player`:return _e(e,t.names,t.index);case`move-roster`:return ve(e,t.names,t.index,t.dir);case`begin`:return ye(e,t.names);case`roll`:return W(e,e=>M(e,n));case`select-action`:return W(e,e=>N(e,t.actionId));case`spend-die`:return W(e,e=>P(e,t.dieId));case`move-queue`:return W(e,e=>F(e,t.index,t.dir));case`lock`:return W(e,e=>I(e));case`move-turn`:return W(e,e=>L(e,t.index,t.dir));case`confirm`:return W(e,e=>R(e));case`resolve-next`:return W(e,e=>z(e,n));case`resolve-round`:return W(e,e=>B(e,n));case`continue`:return W(e,e=>A(e));case`skip-dialogue`:return W(e,e=>j(e));case`new-campaign`:return e.screen===`play`?{screen:`roster`,names:e.game.players.map(e=>e.name)}:e}}function W(e,t){return e.screen===`play`?{screen:`play`,game:t(e.game)}:e}function ge(e,t){if(e.screen!==`roster`)return e;let n=T(t);return n.length>=4?{screen:`roster`,names:n}:{screen:`roster`,names:[...n,`Acolyte ${n.length+1}`]}}function _e(e,t,n){if(e.screen!==`roster`)return e;let r=t.filter((e,t)=>t!==n);return r.length<1?e:{screen:`roster`,names:T(r)}}function ve(e,t,n,r){return e.screen===`roster`?{screen:`roster`,names:E(t,n,r)}:e}function ye(e,t){return e.screen===`roster`?{screen:`play`,game:O(T(t))}:e}var G=new URL(`action_card_frame-BBTzNHh6.png`,import.meta.url).href,be=new URL(`dialogue_banner-DK71TVpQ.png`,import.meta.url).href,xe=new URL(`die_limestone-CfpO8Gg_.png`,import.meta.url).href,Se=new URL(`opponent_warden-cp9LwhQv.png`,import.meta.url).href,K=new URL(`location_cathedral-CKVmqaTT.png`,import.meta.url).href,Ce=new URL(`parallax_far-CWUylDVb.png`,import.meta.url).href,we=new URL(`parallax_mid-elG7AZEA.png`,import.meta.url).href,Te=new URL(`parallax_near-DolXxLwM.png`,import.meta.url).href,Ee=[`none`,`hue-rotate(28deg) saturate(1.15)`,`hue-rotate(150deg) saturate(0.95)`,`hue-rotate(265deg) saturate(1.1)`];function De(e){return e.screen===`roster`?Oe(e.names):e.game.phase===`ending`?Y(e.game):ke(e.game)}function Oe(e){return`<div class="stage roster">
    <img class="location" src="${K}" alt="" />
    <section class="roster-panel">
      <p class="eyebrow">Working title · local prototype</p>
      <h1>The Forsaken Cathedral</h1>
      <p class="lede">One screen, one to four acolytes, one nave. The first name is the host. The roster locks when the encounter begins.</p>
      <div class="roster-list">${e.map((t,n)=>{let r=n===0?`disabled`:``,i=n===e.length-1?`disabled`:``,a=e.length===1?`disabled`:``;return`<div class="roster-row">
        <span class="role">${n===0?`Host`:`Acolyte`}</span>
        <input class="name-input" value="${Q(t)}" maxlength="24" spellcheck="false" aria-label="Name ${n+1}" />
        <button type="button" data-command="move-roster" data-index="${n}" data-dir="-1" aria-label="Move up" ${r}>↑</button>
        <button type="button" data-command="move-roster" data-index="${n}" data-dir="1" aria-label="Move down" ${i}>↓</button>
        <button type="button" data-command="remove-player" data-index="${n}" ${a}>Remove</button>
      </div>`}).join(``)}</div>
      <div class="roster-actions">
        <button type="button" data-command="add-player" ${e.length>=4?`disabled`:``}>Add acolyte</button>
        <button type="button" class="primary" data-command="begin">Begin encounter</button>
      </div>
      <details>
        <summary>Rules this fight is testing</summary>
        <ul>
          <li>The host is the first registered acolyte, and confirms turn order every round.</li>
          <li>A locked queue stays locked. Unspent player dice are lost.</li>
          <li>The warden prepares in the open. Its first die is the primary action.</li>
          <li>A held die becomes the warden’s own guard.</li>
          <li>Invalidated blows fall back: Brace for an acolyte, a new target for the warden.</li>
          <li>The nave is won when the warden falls. If both sides fall together, victory holds.</li>
          <li>Defeat was left open in the design. Here, a fallen party ends the campaign.</li>
        </ul>
      </details>
    </section>
  </div>`}function ke(e){return`<div class="stage play">
    <header class="bar">
      <div>
        <p class="eyebrow">Round ${e.round} · Host ${Q(Z(e))}</p>
        <h1>The Forsaken Cathedral</h1>
      </div>
      <p class="phase">${Q(s[e.phase])}</p>
    </header>
    <div class="scene">
      <img class="layer far" src="${Ce}" alt="" />
      <img class="layer mid" src="${we}" alt="" />
      ${Ae(e)}
      <img class="layer near" src="${Te}" alt="" />
      ${je(e)}
      ${Me(e)}
      ${Be(e)}
      ${e.phase===`results`?Ve(e):``}
    </div>
    ${Ne(e)}
  </div>`}function Ae(e){let t=e.players.filter(e=>e.hp>0).length;return`<div class="fighters">${e.players.map((n,r)=>{let i=1+r*(e.players.length>2?12:9),a=t>2?47:55,o=n.id===e.activePlayerId,s=e.lastHitId===n.id?`is-hit`:``;return`<div class="sprite-wrap ${o?`active`:``} ${s}" style="left:${i}%;height:${a}%">
        <div class="fighter idle${n.hp<=0?` is-down`:``}" style="filter:${X(r,n.hp<=0)}"></div>
        ${q(n.name,n.hp,n.maxHp,n.block,!1)}
      </div>`}).join(``)}
    <div class="sprite-wrap warden ${e.lastHitId===e.warden.id?`is-hit`:``}">
      <img class="fighter" src="${Se}" alt="" style="filter:${X(-1,e.warden.hp<=0)}" />
      ${q(e.warden.name,e.warden.hp,e.warden.maxHp,e.warden.block,!0)}
    </div>
  </div>`}function q(e,t,n,r,i){let a=n<=0?0:Math.max(0,Math.min(100,t/n*100)),o=r>0?`<small>Guard ${r}</small>`:``;return`<div class="plate">
    <b>${Q(e)}</b>
    <div class="hp ${i?`foe`:``}"><span style="width:${a}%"></span></div>
    <small>${t}/${n}</small>
    ${o}
  </div>`}function je(e){return e.log.length===0||e.phase===`dialogue`||e.phase===`results`?``:`<ol class="log" aria-live="polite">${e.log.map(e=>`<li>${Q(e)}</li>`).join(``)}</ol>`}function Me(e){let t=e.opponentPlan;return!t||e.phase===`dialogue`||e.phase===`results`?``:`<aside class="prep">
    <h2>Preparation</h2>
    <div class="pips" aria-label="Warden dice">${t.faces.map((e,n)=>`<span class="pip ${n===0?`primary`:n===t.faces.length-1&&t.unused!=null?`held`:``}">${e}</span>`).join(``)}</div>
    <ul>${t.cards.map(t=>{let n=e.players.find(e=>e.id===t.targetId);return`<li>${t.primary?`Primary`:`Follow-up`}: ${Q(t.name)} ${t.damage} at ${Q(n?.name??`nobody`)}</li>`}).join(``)}${t.unused==null?``:`<li>Held die ${t.unused} is the warden’s guard.</li>`}</ul>
  </aside>`}function Ne(e){return e.phase===`dialogue`||e.phase===`results`?``:e.phase===`roll`?`<footer class="dock single">
      <button type="button" class="primary" data-command="roll">Roll the dice</button>
    </footer>`:e.phase===`confirm`?Re(e):e.phase===`resolve`?ze(e):Pe(e)}function Pe(e){let t=d(e);if(!t)return`<footer class="dock single"><p>Nobody is left to plan.</p></footer>`;let n=e.phase===`plan`&&!t.queueLocked;return`<footer class="dock">
    <section>
      <h2>${Q(t.name)}${t.isHost?` · host`:``}</h2>
      <p class="hint">Card, then a die.</p>
      <div class="dice">${Fe(t,n)}</div>
    </section>
    <section>
      <h2>Actions</h2>
      <div class="cards">${Ie(e)}</div>
    </section>
    <section>
      <h2>Queue</h2>
      ${Le(t,n)}
      <button type="button" class="primary" data-command="lock">Lock queue</button>
    </section>
  </footer>`}function Fe(e,t){return e.dice.length===0?`<p class="hint">No dice yet.</p>`:e.dice.map(e=>{let n=!t||e.spent?`disabled`:``;return`<button type="button" class="die ${e.spent?`spent`:``}" data-command="spend-die" data-id="${e.id}" aria-label="Die showing ${e.face}" ${n}>
        <img src="${xe}" alt="" />
        <span>${e.face}</span>
      </button>`}).join(``)}function Ie(e){return t.map(t=>`<button type="button" class="card ${e.pendingActionId===t.id?`selected`:``}" data-command="select-action" data-id="${t.id}">
      <img src="${G}" alt="" />
      <span class="copy">
        <strong>${Q(t.name)}</strong>
        <em>Tier ${t.tier}</em>
        <small>${Q(t.summary)}</small>
      </span>
    </button>`).join(``)}function Le(e,t){return e.queue.length===0?`<p class="hint">Nothing queued.</p>`:`<ol class="queue">${e.queue.map((n,r)=>{let i=!t||r===0?`disabled`:``,a=!t||r===e.queue.length-1?`disabled`:``;return`<li>
        <span>${Q(n.name)} · ${n.face}</span>
        <button type="button" data-command="move-queue" data-index="${r}" data-dir="-1" aria-label="Move ${Q(n.name)} up" ${i}>↑</button>
        <button type="button" data-command="move-queue" data-index="${r}" data-dir="1" aria-label="Move ${Q(n.name)} down" ${a}>↓</button>
      </li>`}).join(``)}</ol>`}function Re(e){return`<footer class="dock confirm">
    <section>
      <h2>Turn order</h2>
      <ol class="queue">${e.turnOrder.map((t,n)=>{let r=c(e,t),i=r.queue.map(e=>`${e.name} ${e.face}`).join(`, `)||`no actions`,a=n===0?`disabled`:``,o=n===e.turnOrder.length-1?`disabled`:``;return`<li>
        <span><b>${Q(r.name)}</b> · ${Q(i)}</span>
        <button type="button" data-command="move-turn" data-index="${n}" data-dir="-1" aria-label="Move ${Q(r.name)} earlier" ${a}>↑</button>
        <button type="button" data-command="move-turn" data-index="${n}" data-dir="1" aria-label="Move ${Q(r.name)} later" ${o}>↓</button>
      </li>`}).join(``)}</ol>
    </section>
    <section>
      <h2>If confirmed</h2>
      ${J(e,g(e),-1)}
    </section>
    <section class="confirm-action">
      <p class="hint">${Q(Z(e))} confirms this round.</p>
      <button type="button" class="primary" data-command="confirm">Confirm turn order</button>
    </section>
  </footer>`}function ze(e){let t=e.steps[e.stepIndex],n=t?_(e,t):`Nothing left`;return`<footer class="dock confirm">
    <section>
      <h2>Resolution</h2>
      ${J(e,e.steps,e.stepIndex)}
    </section>
    <section class="confirm-action">
      <p class="hint">Next: ${Q(n)}</p>
      <button type="button" class="primary" data-command="resolve-next">Resolve next action</button>
      <button type="button" data-command="resolve-round">Resolve the round</button>
    </section>
  </footer>`}function J(e,t,n){return`<ol class="queue steps">${t.map((t,r)=>`<li class="${r===n?`current`:r<n?`done`:``}">${Q(_(e,t))}</li>`).join(``)}</ol>`}function Be(e){if(e.phase!==`dialogue`)return``;let t=k(e),n=t[e.dialogueIndex]??``;return`<div class="dialogue">
    <div class="banner">
      <img src="${be}" alt="" />
      <div class="banner-copy">
        <p class="count">${e.dialogueIndex+1} / ${t.length}</p>
        <p class="line">${Q(n)}</p>
        <div class="row">
          <button type="button" class="primary" data-command="continue">Continue</button>
          <button type="button" data-command="skip-dialogue">Host skips</button>
        </div>
      </div>
    </div>
  </div>`}function Ve(e){let t=e.result;return`<div class="results">
    <div class="results-card">
      <img src="${G}" alt="" />
      <div class="results-copy">
        <h2>${t?.simultaneous?`Victory, by a shared fall`:`The nave is held`}</h2>
        <p>Round ${t?.rounds??e.round}. The warden is at ${e.warden.hp}.</p>
        <ul>${e.players.map(e=>`<li>${Q(e.name)} · ${e.hp}/${e.maxHp}</li>`).join(``)}</ul>
        ${t?.simultaneous?`<p>Both sides fell. Victory takes precedence.</p>`:``}
        <button type="button" class="primary" data-command="new-campaign">New campaign</button>
      </div>
    </div>
  </div>`}function Y(e){return`<div class="stage ending">
    <img class="location" src="${K}" alt="" />
    <section class="ending-panel">
      <p class="eyebrow">Campaign ending</p>
      <h1>The nave keeps its dead</h1>
      <p class="lede">Defeat was left undecided in the design. This prototype ends the campaign when every acolyte has fallen, and gives that ending its own screen.</p>
      <ul>${e.players.map(t=>`<li>${Q(t.name)} fell at round ${e.result?.rounds??e.round}.</li>`).join(``)}</ul>
      <p>The warden still stands at ${e.warden.hp}.</p>
      <button type="button" class="primary" data-command="new-campaign">Begin another campaign</button>
    </section>
  </div>`}function X(e,t){let n=[`drop-shadow(0 16px 10px rgba(0,0,0,.45))`],r=Ee[e];return r&&r!==`none`&&n.push(r),t&&n.push(`grayscale(0.9) brightness(0.55)`),n.join(` `)}function Z(e){return e.players.find(e=>e.isHost)?.name??`Host`}function Q(e){return e.replaceAll(`&`,`&amp;`).replaceAll(`<`,`&lt;`).replaceAll(`>`,`&gt;`).replaceAll(`"`,`&quot;`).replaceAll(`'`,`&#39;`)}var $=document.querySelector(`#app`);if(!($ instanceof HTMLElement))throw Error(`Missing #app`);He($).catch(e=>{$.className=`boot-error`,$.textContent=e instanceof Error?e.stack??e.message:String(e)});async function He(e){let t=me(),n=We(e),r=()=>{e.innerHTML=De(t);let r=e.querySelector(`.log`);r&&(r.scrollTop=r.scrollHeight),n()};e.addEventListener(`click`,n=>{let i=n.target instanceof Element?n.target.closest(`[data-command]`):null;if(!i||i.matches(`:disabled`))return;let a=qe(i,Ke(e));a&&(t=he(t,a),r())}),document.addEventListener(`keydown`,t=>{t.target instanceof HTMLInputElement||t.target instanceof HTMLTextAreaElement||t.target instanceof HTMLButtonElement||(t.key===`Enter`||t.key===` `)&&(t.preventDefault(),e.querySelector(`button.primary:not(:disabled)`)?.click())}),r(),Ge(e)}var Ue=2e3;function We(e){let t=-1,n=0,r=()=>window.matchMedia(`(prefers-reduced-motion: reduce)`).matches,i=()=>[...e.querySelectorAll(`.fighter.idle:not(.is-down)`)],a=(e,t)=>{if(e<=1)return 0;let n=Math.floor(Math.random()*(e-1));return n>=t?n+1:n},o=()=>{let e=i();if(r()||e.length===0){e.forEach(e=>{e.classList.remove(`is-breathing`,`is-loop`),e.style.animationDelay=``}),t=-1;return}(t<0||t>=e.length)&&(t=Math.floor(Math.random()*e.length),n=performance.now());let a=e.length===1;e.forEach((e,r)=>{if(r!==t){e.classList.remove(`is-breathing`,`is-loop`),e.style.animationDelay=``;return}if(e.classList.toggle(`is-loop`,a),e.classList.contains(`is-breathing`))return;let i=(performance.now()-n)%Ue;e.style.animationDelay=i>30?`${-i}ms`:``,e.classList.add(`is-breathing`)})};return e.addEventListener(`animationend`,e=>{if(!(e.target instanceof HTMLElement)||!e.target.isConnected||e.animationName!==`acolyte-idle`)return;let r=i().length;r<=1||(t=a(r,t),n=performance.now(),o())}),o}function Ge(e){if(window.matchMedia(`(prefers-reduced-motion: reduce)`).matches)return;let t=0,n=0,r=null,i=null,a=()=>{if(i?.isConnected)return i;let t=e.querySelector(`.scene`);return i=t instanceof HTMLElement?t:null,i};e.addEventListener(`pointermove`,t=>{let n=e.querySelector(`.stage`);if(!(n instanceof HTMLElement))return;let i=n.getBoundingClientRect();if(i.width<=0)return;let a=(t.clientX-i.left)/i.width;r=Math.max(-1,Math.min(1,(a-.5)*2))}),e.addEventListener(`pointerleave`,()=>{r=null});let o=e=>{let i=Math.sin(e/900)*.72;t+=((r===null?i:r)-t)*.14;let s=a();s&&Math.abs(t-n)>.004&&(n=t,s.style.setProperty(`--sway`,String(t))),requestAnimationFrame(o)};requestAnimationFrame(o)}function Ke(e){return[...e.querySelectorAll(`input.name-input`)].map(e=>e.value)}function qe(e,t){let n=e.dataset.command,r=Number(e.dataset.id),i=Number(e.dataset.index),a=Number(e.dataset.dir)<0?-1:1;switch(n){case`add-player`:return{type:`add-player`,names:t};case`remove-player`:return{type:`remove-player`,names:t,index:i};case`move-roster`:return{type:`move-roster`,names:t,index:i,dir:a};case`begin`:return{type:`begin`,names:t};case`roll`:return{type:`roll`};case`select-action`:return{type:`select-action`,actionId:r};case`spend-die`:return{type:`spend-die`,dieId:r};case`move-queue`:return{type:`move-queue`,index:i,dir:a};case`lock`:return{type:`lock`};case`move-turn`:return{type:`move-turn`,index:i,dir:a};case`confirm`:return{type:`confirm`};case`resolve-next`:return{type:`resolve-next`};case`resolve-round`:return{type:`resolve-round`};case`continue`:return{type:`continue`};case`skip-dialogue`:return{type:`skip-dialogue`};case`new-campaign`:return{type:`new-campaign`};default:return null}}