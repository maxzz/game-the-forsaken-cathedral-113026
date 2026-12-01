(function(){const n=document.createElement("link").relList;if(n&&n.supports&&n.supports("modulepreload"))return;for(const o of document.querySelectorAll('link[rel="modulepreload"]'))t(o);new MutationObserver(o=>{for(const s of o)if(s.type==="childList")for(const i of s.addedNodes)i.tagName==="LINK"&&i.rel==="modulepreload"&&t(i)}).observe(document,{childList:!0,subtree:!0});function r(o){const s={};return o.integrity&&(s.integrity=o.integrity),o.referrerPolicy&&(s.referrerPolicy=o.referrerPolicy),o.crossOrigin==="use-credentials"?s.credentials="include":o.crossOrigin==="anonymous"?s.credentials="omit":s.credentials="same-origin",s}function t(o){if(o.ep)return;o.ep=!0;const s=r(o);fetch(o.href,s)}})();const G=18,W=22,Q=10,V=2,Y=3,P=10,z=4,J=4,X=3,Z=4,q=1,ee=101,ne=102,te=100,re=1e3,L=[{id:1,name:"Strike",tier:1,kind:"strike",summary:"Die as damage."},{id:2,name:"Guard",tier:1,kind:"guard",summary:"Die as block."},{id:3,name:"Hymn",tier:4,kind:"hymn",summary:"Recover 3."},{id:5,name:"Reckless",tier:5,kind:"reckless",summary:"Hit +4, lose 4."},{id:4,name:"Judgment",tier:6,kind:"judgment",summary:"Deal 10."}];function g(e){const n=L.find(r=>r.id===e);if(!n)throw new Error(`Unknown action ${e}`);return n}function oe(e){return W+Math.max(0,e-1)*Q}const se=["Moonlight falls through the broken rose. The warden of the nave does not kneel.","Roll, queue what you will do, and lock it. A locked queue cannot be unsaid.","The host confirms the order. Then each blow lands, one at a time."],ie=["The warden sinks. For a moment the nave belongs to the living."],ae=["The party has fallen. How defeat works was left open; this prototype ends the campaign here."],le={dialogue:"Dialogue sits over the nave. Continue, or the host may skip.",roll:"Roll the dice. The warden prepares where everyone can see it.",plan:"Queue the active acolyte, then lock. A lock cannot be undone.",confirm:"The host confirms this round’s order. The preparation stays visible.",resolve:"One action at a time. The warden’s primary action leads its own.",results:"The encounter is over.",ending:"The campaign ends here."};function y(e,n){const r=e.players.find(t=>t.id===n);if(!r)throw new Error(`Missing player ${n}`);return r}function R(e){var n;return e.players.find(r=>r.isHost)??y(e,((n=e.players[0])==null?void 0:n.id)??1)}function N(e){return e.players.filter(n=>n.hp>0)}function w(e){return e.activePlayerId==null?null:e.players.find(n=>n.id===e.activePlayerId)??null}function $(e,n,r){return{...e,players:e.players.map(t=>t.id===n?r(t):t)}}function T(e,n){return{...e,warden:n(e.warden)}}function l(e,n){return{...e,log:[...e.log,n]}}function v(e,n,r){const t=Math.min(Math.max(n,0),Math.max(r,0)),o=Math.max(r,0)-t;return{hp:Math.max(0,e-o),block:Math.max(n,0)-t,dealt:o,absorbed:t}}function M(e){var r;const n=[];for(const t of e.turnOrder){const o=y(e,t);if(!(o.hp<=0))for(const s of o.queue)n.push({kind:"player",playerId:t,actionId:s.actionId,name:s.name,face:s.face})}for(const t of((r=e.opponentPlan)==null?void 0:r.cards)??[])n.push({kind:"opponent",cardId:t.cardId,cardName:t.name,face:t.face,targetId:t.targetId,primary:t.primary,damage:t.damage});return n.push({kind:"end-round"}),n}function _(e,n){if(n.kind==="end-round")return"Guard fades";if(n.kind==="player")return`${y(e,n.playerId).name} · ${n.name} · die ${n.face}`;const r=e.players.find(o=>o.id===n.targetId);return`${n.primary?"Primary · ":""}Warden · ${n.cardName} · ${n.damage} · ${(r==null?void 0:r.name)??"nobody"}`}function ce(e){return e.warden.hp<=0?"victory":e.players.every(n=>n.hp<=0)?"defeat":null}function de(e){return e.warden.hp<=0&&e.players.every(n=>n.hp<=0)}function ue(e,n,r){return n.kind==="end-round"?e:n.kind==="opponent"?me(e,n,r):pe(e,n)}function pe(e,n){const r=y(e,n.playerId),t=g(n.actionId);if(r.hp<=0)return l(e,`${r.name} has fallen. ${t.name} is skipped.`);if((t.kind==="strike"||t.kind==="judgment"||t.kind==="reckless")&&e.warden.hp<=0)return ve(e,r,`${t.name} is invalidated: the warden has already fallen.`);switch(t.kind){case"strike":return fe(e,r,n.face);case"guard":return he(e,r,n.face);case"hymn":return ye(e,r,n.face);case"judgment":return $e(e,r,n.face);case"reckless":return be(e,r,n.face)}}function fe(e,n,r){const t=e.warden.hp,o=v(e.warden.hp,e.warden.block,r),s=T(e,i=>({...i,hp:o.hp,block:o.block}));return l({...s,lastHitId:x(e.warden.id,o)},`${n.name} spends ${r} on Strike. The warden takes ${o.dealt}${I(o)}. ${t} → ${o.hp}.`)}function he(e,n,r){const t=n.block+r;return l($(e,n.id,o=>({...o,block:t})),`${n.name} spends ${r} on Guard. Block is now ${t}.`)}function ye(e,n,r){const t=Math.min(Y,n.maxHp-n.hp);if(t<=0)return l(e,`${n.name} spends ${r} on Hymn, already unwounded.`);const o=n.hp+t;return l($(e,n.id,s=>({...s,hp:o})),`${n.name} spends ${r} on Hymn and recovers ${t}. ${n.hp} → ${o}.`)}function $e(e,n,r){const t=e.warden.hp,o=v(e.warden.hp,e.warden.block,P),s=T(e,i=>({...i,hp:o.hp,block:o.block}));return l({...s,lastHitId:x(e.warden.id,o)},`${n.name} spends ${r} on Judgment for ${P}. The warden takes ${o.dealt}${I(o)}. ${t} → ${o.hp}.`)}function be(e,n,r){const t=r+z,o=e.warden.hp,s=v(e.warden.hp,e.warden.block,t);let i=T(e,c=>({...c,hp:s.hp,block:s.block}));const a=v(n.hp,0,J);i=$(i,n.id,c=>({...c,hp:a.hp}));const u=s.dealt>0?e.warden.id:a.dealt>0?n.id:e.lastHitId;return l({...i,lastHitId:u},`${n.name} spends ${r} on Reckless for ${t} and suffers ${a.dealt}. The warden takes ${s.dealt}${I(s)}. ${o} → ${s.hp}. ${n.name} is at ${a.hp}.`)}function me(e,n,r){const t=y(e,n.targetId);let o=t,s=!1;if(t.hp<=0){const p=N(e);if(p.length===0)return l(e,`${n.cardName} is invalidated: nobody remains.`);const m=Math.min(p.length-1,Math.floor(r.next()*p.length)),b=p[m];if(!b)return l(e,`${n.cardName} is invalidated: nobody remains.`);o=b,s=!0}const i=o.hp,a=v(o.hp,o.block,n.damage),u=$(e,o.id,p=>({...p,hp:a.hp,block:a.block})),c=n.primary?"Primary ":"",h=s?`${n.cardName} was aimed at ${t.name}, who has fallen. Fallback: it retargets ${o.name}. `:"";return l({...u,lastHitId:x(o.id,a)},`${h}${c}${n.cardName} for ${n.damage} hits ${o.name} for ${a.dealt}${I(a)}. ${i} → ${a.hp}.`)}function I(e){return e.absorbed>0?` (${e.absorbed} blocked)`:""}function x(e,n){return n.dealt>0||n.absorbed>0?e:null}function ve(e,n,r){const t=n.block+q;return l($(e,n.id,o=>({...o,block:t})),`${r} Fallback: Brace. ${n.name} gains ${q} block (${t}).`)}function we(e){return 1+Math.floor(e.next()*6)}function D(e,n){return Array.from({length:n},()=>we(e))}function ke(e){return 1+Math.floor(e.next()*3)}function Ie(e,n){const r=N(e);if(r.length===0)throw new Error("The warden prepared with nobody left to face");const t=D(n,ke(n)),o=t.length>=2,s=o?t[t.length-1]??null:null,a=(o?t.slice(0,-1):t).map((u,c)=>{const h=c===0,p=h&&u>=Z,m=Math.min(r.length-1,Math.floor(n.next()*r.length)),b=r[m];if(!b)throw new Error("The warden prepared without a target");return{cardId:p?ne:ee,name:p?"Crush":"Smite",face:u,targetId:b.id,primary:h,damage:p?u+X:u}});return{faces:t,unused:s,cards:a}}function ge(e,n){const r=[`The warden rolls ${n.faces.join(", ")}.`];n.unused!=null&&r.push(`The last die, ${n.unused}, is held as the warden's own guard.`);for(const t of n.cards){const o=e.players.find(i=>i.id===t.targetId),s=t.primary?"Primary":"Follow-up";r.push(`${s}: ${t.name} for ${t.damage} at ${(o==null?void 0:o.name)??"nobody"}.`)}return r}function Te(e,n){const r=e.replace(/\s+/g," ").trim().slice(0,24);return r.length>0?r:`Acolyte ${n+1}`}function A(e){const n=e.slice(0,4).map((r,t)=>Te(r,t));return n.length>0?n:["Acolyte 1"]}function xe(e,n,r){const t=n+r;if(n<0||t<0||n>=e.length||t>=e.length)return[...e];const o=[...e],[s]=o.splice(n,1);return s==null?[...e]:(o.splice(t,0,s),o)}function Ae(e,n){return e.map((r,t)=>({id:t+1,name:r,isHost:t===0,hp:n,maxHp:n,block:0,dice:[],queue:[],queueLocked:!1}))}function Pe(e){const n=Ae(e,G),r=oe(n.length);return{round:1,phase:"dialogue",players:n,warden:{id:te,name:"Warden",hp:r,maxHp:r,block:0},turnOrder:n.map(t=>t.id),activePlayerId:null,pendingActionId:null,opponentPlan:null,steps:[],stepIndex:0,log:[],dialogueKind:"intro",dialogueIndex:0,result:null,nextDieId:re,lastHitId:null}}function O(e){return e.dialogueKind==="victory"?ie:e.dialogueKind==="defeat"?ae:se}function qe(e){if(e.phase!=="dialogue")return e;const n=O(e);return e.dialogueIndex<n.length-1?{...e,dialogueIndex:e.dialogueIndex+1}:C(e)}function Ee(e){return e.phase!=="dialogue"?e:C(l(e,`${R(e).name} skips the dialogue.`))}function He(e,n){if(e.phase!=="roll")return e;const r=e.turnOrder.filter(c=>y(e,c).hp>0);if(r.length===0)return j(e,"defeat");let t=e.nextDieId;const o=[],s=new Map;for(const c of r){const h=D(n,V),p=h.map(m=>{const b={id:t,face:m,spent:!1};return t+=1,b});s.set(c,p),o.push({id:c,faces:h})}let i={...e,players:e.players.map(c=>{const h=s.get(c.id);return h?{...c,dice:h,queue:[],queueLocked:!1,block:0}:{...c,dice:[],queue:[],queueLocked:!0,block:0}}),turnOrder:r,nextDieId:t,warden:{...e.warden,block:0},opponentPlan:null,steps:[],stepIndex:0,pendingActionId:null,activePlayerId:r[0]??null,lastHitId:null};const a=Ie(i,n);i={...i,opponentPlan:a,warden:{...i.warden,block:a.unused??0},phase:"plan"};let u=l(i,`Round ${i.round}. The nave draws breath.`);for(const c of o)u=l(u,`${y(u,c.id).name} rolls ${c.faces.join(", ")}.`);for(const c of ge(u,a))u=l(u,c);return u}function Le(e,n){if(e.phase!=="plan")return e;const r=w(e);if(!r)return e;if(r.queueLocked)return l(e,`${r.name}'s queue is locked.`);const t=g(n);return e.pendingActionId===t.id?{...e,pendingActionId:null}:{...e,pendingActionId:t.id}}function Re(e,n){if(e.phase!=="plan")return e;const r=w(e);if(!r)return e;if(r.queueLocked)return l(e,`${r.name}'s queue is locked.`);if(e.pendingActionId==null)return l(e,"Choose an action, then a die.");const t=g(e.pendingActionId),o=r.dice.find(s=>s.id===n);return o?o.spent?l(e,"That die is already in the queue."):o.face<t.tier?l(e,`${t.name} needs a die of ${t.tier} or higher. This die shows ${o.face}.`):$({...e,pendingActionId:null},r.id,s=>({...s,dice:s.dice.map(i=>i.id===o.id?{...i,spent:!0}:i),queue:[...s.queue,{actionId:t.id,name:t.name,face:o.face,dieId:o.id}]})):l(e,"That die belongs to someone else.")}function Ne(e,n,r){if(e.phase!=="plan")return e;const t=w(e);if(!t)return e;if(t.queueLocked)return l(e,`${t.name}'s queue is locked.`);const o=n+r;if(n<0||o<0||n>=t.queue.length||o>=t.queue.length)return e;const s=[...t.queue],[i]=s.splice(n,1);return i?(s.splice(o,0,i),$(e,t.id,a=>({...a,queue:s}))):e}function Me(e){if(e.phase!=="plan")return e;const n=w(e);if(!n||n.queueLocked)return e;const r=n.dice.filter(i=>!i.spent).length,t=$({...e,pendingActionId:null},n.id,i=>({...i,queueLocked:!0})),o=Ce(t,n.id),s=r>0?` ${r} unspent ${r===1?"die is":"dice are"} lost.`:"";return o?l({...t,activePlayerId:o.id},`${n.name} locks the queue.${s} ${o.name} plans next.`):l({...t,activePlayerId:null,phase:"confirm"},`${n.name} locks the queue.${s} The host may confirm the order.`)}function _e(e,n,r){if(e.phase!=="confirm")return e;const t=n+r;if(n<0||t<0||n>=e.turnOrder.length||t>=e.turnOrder.length)return e;const o=[...e.turnOrder],[s]=o.splice(n,1);return s==null?e:(o.splice(t,0,s),{...e,turnOrder:o})}function De(e){if(e.phase!=="confirm")return e;const n=e.turnOrder.map(r=>y(e,r).name).join(", ");return l({...e,phase:"resolve",steps:M(e),stepIndex:0},`${R(e).name} confirms the order: ${n}.`)}function S(e,n){if(e.phase!=="resolve")return e;const r=e.steps[e.stepIndex];if(!r)return e;if(r.kind==="end-round")return Se(e);const t=ue(e,r,n),o=ce(t);return o?j(t,o):{...t,stepIndex:e.stepIndex+1}}function Oe(e,n){let r=e;for(let t=0;r.phase==="resolve"&&t<40;t+=1)r=S(r,n);return r}function Se(e){const n={...e,players:e.players.map(r=>({...r,block:0})),warden:{...e.warden,block:0},phase:"roll",round:e.round+1,steps:[],stepIndex:0,opponentPlan:null,pendingActionId:null,activePlayerId:null,lastHitId:null};return l(n,"Guard fades. The round ends.")}function C(e){var r;if(e.dialogueKind==="intro")return{...e,phase:"roll",dialogueKind:null,dialogueIndex:0};const n=((r=e.result)==null?void 0:r.kind)==="defeat"?"ending":"results";return{...e,phase:n}}function j(e,n){const r=de(e),t=r?"The last blow takes both sides. Victory takes precedence.":n==="victory"?"The warden falls.":"The party has fallen.",o=n;return l({...e,phase:"dialogue",result:{kind:n,simultaneous:r,rounds:e.round},dialogueKind:o,dialogueIndex:0,pendingActionId:null,activePlayerId:null},t)}function Ce(e,n){const r=e.turnOrder.indexOf(n);for(let t=1;t<=e.turnOrder.length;t+=1){const o=e.turnOrder[(r+t)%e.turnOrder.length];if(o==null)continue;const s=e.players.find(i=>i.id===o);if(s&&s.hp>0&&!s.queueLocked)return s}return null}const je={next:()=>Math.random()};function Ue(){return{screen:"roster",names:["Acolyte"]}}function Be(e,n,r=je){switch(n.type){case"add-player":return Fe(e,n.names);case"remove-player":return Ke(e,n.names,n.index);case"move-roster":return Ge(e,n.names,n.index,n.dir);case"begin":return We(e,n.names);case"roll":return f(e,t=>He(t,r));case"select-action":return f(e,t=>Le(t,n.actionId));case"spend-die":return f(e,t=>Re(t,n.dieId));case"move-queue":return f(e,t=>Ne(t,n.index,n.dir));case"lock":return f(e,t=>Me(t));case"move-turn":return f(e,t=>_e(t,n.index,n.dir));case"confirm":return f(e,t=>De(t));case"resolve-next":return f(e,t=>S(t,r));case"resolve-round":return f(e,t=>Oe(t,r));case"continue":return f(e,t=>qe(t));case"skip-dialogue":return f(e,t=>Ee(t));case"new-campaign":return e.screen!=="play"?e:{screen:"roster",names:e.game.players.map(t=>t.name)}}}function f(e,n){return e.screen!=="play"?e:{screen:"play",game:n(e.game)}}function Fe(e,n){if(e.screen!=="roster")return e;const r=A(n);return r.length>=4?{screen:"roster",names:r}:{screen:"roster",names:[...r,`Acolyte ${r.length+1}`]}}function Ke(e,n,r){if(e.screen!=="roster")return e;const t=n.filter((o,s)=>s!==r);return t.length<1?e:{screen:"roster",names:A(t)}}function Ge(e,n,r,t){return e.screen!=="roster"?e:{screen:"roster",names:xe(n,r,t)}}function We(e,n){return e.screen!=="roster"?e:{screen:"play",game:Pe(A(n))}}const U="/assets/action_card_frame-BBTzNHh6.png",Qe="/assets/dialogue_banner-DK71TVpQ.png",Ve="/assets/die_limestone-CfpO8Gg_.png",Ye="/assets/opponent_warden-cp9LwhQv.png",ze="/assets/player_acolyte-BiU2x2wd.png",B="/assets/location_cathedral-CKVmqaTT.png",Je="/assets/parallax_far-CWUylDVb.png",Xe="/assets/parallax_mid-elG7AZEA.png",Ze="/assets/parallax_near-DolXxLwM.png",en=["none","hue-rotate(28deg) saturate(1.15)","hue-rotate(150deg) saturate(0.95)","hue-rotate(265deg) saturate(1.1)"];function nn(e){return e.screen==="roster"?tn(e.names):e.game.phase==="ending"?bn(e.game):rn(e.game)}function tn(e){const n=e.map((t,o)=>{const s=o===0?"disabled":"",i=o===e.length-1?"disabled":"",a=e.length===1?"disabled":"";return`<div class="roster-row">
        <span class="role">${o===0?"Host":"Acolyte"}</span>
        <input class="name-input" value="${d(t)}" maxlength="24" spellcheck="false" aria-label="Name ${o+1}" />
        <button type="button" data-command="move-roster" data-index="${o}" data-dir="-1" aria-label="Move up" ${s}>↑</button>
        <button type="button" data-command="move-roster" data-index="${o}" data-dir="1" aria-label="Move down" ${i}>↓</button>
        <button type="button" data-command="remove-player" data-index="${o}" ${a}>Remove</button>
      </div>`}).join(""),r=e.length>=4?"disabled":"";return`<div class="stage roster">
    <img class="location" src="${B}" alt="" />
    <section class="roster-panel">
      <p class="eyebrow">Working title · local prototype</p>
      <h1>The Forsaken Cathedral</h1>
      <p class="lede">One screen, one to four acolytes, one nave. The first name is the host. The roster locks when the encounter begins.</p>
      <div class="roster-list">${n}</div>
      <div class="roster-actions">
        <button type="button" data-command="add-player" ${r}>Add acolyte</button>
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
  </div>`}function rn(e){return`<div class="stage play">
    <header class="bar">
      <div>
        <p class="eyebrow">Round ${e.round} · Host ${d(K(e))}</p>
        <h1>The Forsaken Cathedral</h1>
      </div>
      <p class="phase">${d(le[e.phase])}</p>
    </header>
    <div class="scene">
      <img class="layer far" src="${Je}" alt="" />
      <img class="layer mid" src="${Xe}" alt="" />
      ${on(e)}
      <img class="layer near" src="${Ze}" alt="" />
      ${sn(e)}
      ${an(e)}
      ${yn(e)}
      ${e.phase==="results"?$n(e):""}
    </div>
    ${ln(e)}
  </div>`}function on(e){const n=e.players.filter(o=>o.hp>0).length,r=e.players.map((o,s)=>{const i=1+s*(e.players.length>2?12:9),a=n>2?76:92,u=o.id===e.activePlayerId,c=e.lastHitId===o.id?"is-hit":"";return`<div class="sprite-wrap ${u?"active":""} ${c}" style="left:${i}%;height:${a}%">
        <img class="fighter" src="${ze}" alt="" style="filter:${H(s,o.hp<=0)}" />
        ${E(o.name,o.hp,o.maxHp,o.block,!1)}
      </div>`}).join(""),t=e.lastHitId===e.warden.id?"is-hit":"";return`<div class="fighters">${r}
    <div class="sprite-wrap warden ${t}">
      <img class="fighter" src="${Ye}" alt="" style="filter:${H(-1,e.warden.hp<=0)}" />
      ${E(e.warden.name,e.warden.hp,e.warden.maxHp,e.warden.block,!0)}
    </div>
  </div>`}function E(e,n,r,t,o){const s=r<=0?0:Math.max(0,Math.min(100,n/r*100)),i=t>0?`<small>Guard ${t}</small>`:"";return`<div class="plate">
    <b>${d(e)}</b>
    <div class="hp ${o?"foe":""}"><span style="width:${s}%"></span></div>
    <small>${n}/${r}</small>
    ${i}
  </div>`}function sn(e){return e.log.length===0||e.phase==="dialogue"||e.phase==="results"?"":`<ol class="log" aria-live="polite">${e.log.map(r=>`<li>${d(r)}</li>`).join("")}</ol>`}function an(e){const n=e.opponentPlan;if(!n||e.phase==="dialogue"||e.phase==="results")return"";const r=n.faces.map((s,i)=>`<span class="pip ${i===0?"primary":i===n.faces.length-1&&n.unused!=null?"held":""}">${s}</span>`).join(""),t=n.cards.map(s=>{const i=e.players.find(a=>a.id===s.targetId);return`<li>${s.primary?"Primary":"Follow-up"}: ${d(s.name)} ${s.damage} at ${d((i==null?void 0:i.name)??"nobody")}</li>`}).join(""),o=n.unused==null?"":`<li>Held die ${n.unused} is the warden’s guard.</li>`;return`<aside class="prep">
    <h2>Preparation</h2>
    <div class="pips" aria-label="Warden dice">${r}</div>
    <ul>${t}${o}</ul>
  </aside>`}function ln(e){return e.phase==="dialogue"||e.phase==="results"?"":e.phase==="roll"?`<footer class="dock single">
      <button type="button" class="primary" data-command="roll">Roll the dice</button>
    </footer>`:e.phase==="confirm"?fn(e):e.phase==="resolve"?hn(e):cn(e)}function cn(e){const n=w(e);if(!n)return'<footer class="dock single"><p>Nobody is left to plan.</p></footer>';const r=e.phase==="plan"&&!n.queueLocked;return`<footer class="dock">
    <section>
      <h2>${d(n.name)}${n.isHost?" · host":""}</h2>
      <p class="hint">Card, then a die.</p>
      <div class="dice">${dn(n,r)}</div>
    </section>
    <section>
      <h2>Actions</h2>
      <div class="cards">${un(e)}</div>
    </section>
    <section>
      <h2>Queue</h2>
      ${pn(n,r)}
      <button type="button" class="primary" data-command="lock">Lock queue</button>
    </section>
  </footer>`}function dn(e,n){return e.dice.length===0?'<p class="hint">No dice yet.</p>':e.dice.map(r=>{const t=!n||r.spent?"disabled":"";return`<button type="button" class="die ${r.spent?"spent":""}" data-command="spend-die" data-id="${r.id}" aria-label="Die showing ${r.face}" ${t}>
        <img src="${Ve}" alt="" />
        <span>${r.face}</span>
      </button>`}).join("")}function un(e){return L.map(n=>`<button type="button" class="card ${e.pendingActionId===n.id?"selected":""}" data-command="select-action" data-id="${n.id}">
      <img src="${U}" alt="" />
      <span class="copy">
        <strong>${d(n.name)}</strong>
        <em>Tier ${n.tier}</em>
        <small>${d(n.summary)}</small>
      </span>
    </button>`).join("")}function pn(e,n){return e.queue.length===0?'<p class="hint">Nothing queued.</p>':`<ol class="queue">${e.queue.map((r,t)=>{const o=!n||t===0?"disabled":"",s=!n||t===e.queue.length-1?"disabled":"";return`<li>
        <span>${d(r.name)} · ${r.face}</span>
        <button type="button" data-command="move-queue" data-index="${t}" data-dir="-1" aria-label="Move ${d(r.name)} up" ${o}>↑</button>
        <button type="button" data-command="move-queue" data-index="${t}" data-dir="1" aria-label="Move ${d(r.name)} down" ${s}>↓</button>
      </li>`}).join("")}</ol>`}function fn(e){return`<footer class="dock confirm">
    <section>
      <h2>Turn order</h2>
      <ol class="queue">${e.turnOrder.map((r,t)=>{const o=y(e,r),s=o.queue.map(u=>`${u.name} ${u.face}`).join(", ")||"no actions",i=t===0?"disabled":"",a=t===e.turnOrder.length-1?"disabled":"";return`<li>
        <span><b>${d(o.name)}</b> · ${d(s)}</span>
        <button type="button" data-command="move-turn" data-index="${t}" data-dir="-1" aria-label="Move ${d(o.name)} earlier" ${i}>↑</button>
        <button type="button" data-command="move-turn" data-index="${t}" data-dir="1" aria-label="Move ${d(o.name)} later" ${a}>↓</button>
      </li>`}).join("")}</ol>
    </section>
    <section>
      <h2>If confirmed</h2>
      ${F(e,M(e),-1)}
    </section>
    <section class="confirm-action">
      <p class="hint">${d(K(e))} confirms this round.</p>
      <button type="button" class="primary" data-command="confirm">Confirm turn order</button>
    </section>
  </footer>`}function hn(e){const n=e.steps[e.stepIndex],r=n?_(e,n):"Nothing left";return`<footer class="dock confirm">
    <section>
      <h2>Resolution</h2>
      ${F(e,e.steps,e.stepIndex)}
    </section>
    <section class="confirm-action">
      <p class="hint">Next: ${d(r)}</p>
      <button type="button" class="primary" data-command="resolve-next">Resolve next action</button>
      <button type="button" data-command="resolve-round">Resolve the round</button>
    </section>
  </footer>`}function F(e,n,r){return`<ol class="queue steps">${n.map((t,o)=>`<li class="${o===r?"current":o<r?"done":""}">${d(_(e,t))}</li>`).join("")}</ol>`}function yn(e){if(e.phase!=="dialogue")return"";const n=O(e),r=n[e.dialogueIndex]??"";return`<div class="dialogue">
    <div class="banner">
      <img src="${Qe}" alt="" />
      <div class="banner-copy">
        <p class="count">${e.dialogueIndex+1} / ${n.length}</p>
        <p class="line">${d(r)}</p>
        <div class="row">
          <button type="button" class="primary" data-command="continue">Continue</button>
          <button type="button" data-command="skip-dialogue">Host skips</button>
        </div>
      </div>
    </div>
  </div>`}function $n(e){const n=e.result,r=n!=null&&n.simultaneous?"Victory, by a shared fall":"The nave is held";return`<div class="results">
    <div class="results-card">
      <img src="${U}" alt="" />
      <div class="results-copy">
        <h2>${r}</h2>
        <p>Round ${(n==null?void 0:n.rounds)??e.round}. The warden is at ${e.warden.hp}.</p>
        <ul>${e.players.map(t=>`<li>${d(t.name)} · ${t.hp}/${t.maxHp}</li>`).join("")}</ul>
        ${n!=null&&n.simultaneous?"<p>Both sides fell. Victory takes precedence.</p>":""}
        <button type="button" class="primary" data-command="new-campaign">New campaign</button>
      </div>
    </div>
  </div>`}function bn(e){return`<div class="stage ending">
    <img class="location" src="${B}" alt="" />
    <section class="ending-panel">
      <p class="eyebrow">Campaign ending</p>
      <h1>The nave keeps its dead</h1>
      <p class="lede">Defeat was left undecided in the design. This prototype ends the campaign when every acolyte has fallen, and gives that ending its own screen.</p>
      <ul>${e.players.map(n=>{var r;return`<li>${d(n.name)} fell at round ${((r=e.result)==null?void 0:r.rounds)??e.round}.</li>`}).join("")}</ul>
      <p>The warden still stands at ${e.warden.hp}.</p>
      <button type="button" class="primary" data-command="new-campaign">Begin another campaign</button>
    </section>
  </div>`}function H(e,n){const r=["drop-shadow(0 16px 10px rgba(0,0,0,.45))"],t=en[e];return t&&t!=="none"&&r.push(t),n&&r.push("grayscale(0.9) brightness(0.55)"),r.join(" ")}function K(e){var n;return((n=e.players.find(r=>r.isHost))==null?void 0:n.name)??"Host"}function d(e){return e.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;")}const k=document.querySelector("#app");if(!(k instanceof HTMLElement))throw new Error("Missing #app");mn(k).catch(e=>{k.className="boot-error",k.textContent=e instanceof Error?e.stack??e.message:String(e)});async function mn(e){let n=Ue();const r=()=>{e.innerHTML=nn(n);const t=e.querySelector(".log");t&&(t.scrollTop=t.scrollHeight)};e.addEventListener("click",t=>{const o=t.target instanceof Element?t.target.closest("[data-command]"):null;if(!o||o.matches(":disabled"))return;const s=wn(o,vn(e));s&&(n=Be(n,s),r())}),document.addEventListener("keydown",t=>{var o;t.target instanceof HTMLInputElement||t.target instanceof HTMLTextAreaElement||t.target instanceof HTMLButtonElement||t.key!=="Enter"&&t.key!==" "||(t.preventDefault(),(o=e.querySelector("button.primary:not(:disabled)"))==null||o.click())}),r()}function vn(e){return[...e.querySelectorAll("input.name-input")].map(n=>n.value)}function wn(e,n){const r=e.dataset.command,t=Number(e.dataset.id),o=Number(e.dataset.index),s=Number(e.dataset.dir)<0?-1:1;switch(r){case"add-player":return{type:"add-player",names:n};case"remove-player":return{type:"remove-player",names:n,index:o};case"move-roster":return{type:"move-roster",names:n,index:o,dir:s};case"begin":return{type:"begin",names:n};case"roll":return{type:"roll"};case"select-action":return{type:"select-action",actionId:t};case"spend-die":return{type:"spend-die",dieId:t};case"move-queue":return{type:"move-queue",index:o,dir:s};case"lock":return{type:"lock"};case"move-turn":return{type:"move-turn",index:o,dir:s};case"confirm":return{type:"confirm"};case"resolve-next":return{type:"resolve-next"};case"resolve-round":return{type:"resolve-round"};case"continue":return{type:"continue"};case"skip-dialogue":return{type:"skip-dialogue"};case"new-campaign":return{type:"new-campaign"};default:return null}}
