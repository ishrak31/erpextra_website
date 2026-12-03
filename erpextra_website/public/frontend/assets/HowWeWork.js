import{A as e,B as t,E as n,I as r,O as i,S as a,U as o,c as s,d as c,g as l,h as u,i as d,lt as f,p,s as m,t as h,ut as g,w as _}from"./_plugin-vue_export-helper.js";import{T as v,U as y,V as b,_ as x,l as S,s as C,u as w}from"./index.js";import{n as T,t as E}from"./ScrollTrigger.js";import{t as ee}from"./UiSectionHeader.js";var D={id:`erpHowWeWork`,class:`erp-hww-editorial`,"data-no-motion":``},O={class:`erp-hww-inner`},k={class:`erp-hww-head`},A=[`data-step`],j={class:`erp-hww-slide-copy`},M={class:`erp-hww-slide-meta`},N={class:`erp-hww-slide-count erp-mono`},P={class:`erp-hww-slide-title`},F={class:`erp-hww-slide-desc`},I={class:`erp-hww-slide-progress`,"aria-hidden":`true`},L={class:`erp-hww-slide-visual`},R=[`src`,`alt`,`onError`],z=[`innerHTML`],B=h({__name:`HowWeWork`,props:{values:{type:Object,default:()=>({})}},setup(h){T.registerPlugin(E),y(E);let B=h,V=[{step_num:`01`,step_title:`Discovery & Analysis`,step_desc:`Audit existing processes, chart of accounts structure, and departmental reporting requirements before configuration.`,step_image:``},{step_num:`02`,step_title:`GAP & BRD Alignment`,step_desc:`Separate standard ERP modules from documented custom business logic with clear sign-off criteria.`,step_image:``},{step_num:`03`,step_title:`Design & Prototype`,step_desc:`Review configured screens, print templates, and approval workflows with key department stakeholders.`,step_image:``},{step_num:`04`,step_title:`Configuration & Build`,step_desc:`Implement workflows, custom fields, and third-party API connectors across structured weekly sprints.`,step_image:``},{step_num:`05`,step_title:`Testing & UAT`,step_desc:`Validate real transaction scenarios, role permissions, and financial statements alongside your end users.`,step_image:``},{step_num:`06`,step_title:`Go-Live & Support`,step_desc:`Migrate verified opening balances, train operators, and run post-launch hypercare with dedicated architects.`,step_image:``}],H=m(()=>B.values||{}),U=m(()=>{let e=H.value.steps;return Array.isArray(e)&&e.length?e:V}),W=m(()=>H.value.full_process_text||H.value.full_process_url),G=m(()=>w(H.value.full_process_url)||`/how-we-work`),K=t(null),q=t(new Set),J,Y,X=!1;function Z(e){let t=e?.step_image;return!!t&&!q.value.has(t)}function Q(e){if(!e||q.value.has(e))return;let t=new Set(q.value);t.add(e),q.value=t}function $(e,t){return C(e.step_num,t)}function te(e){return`${(e+1)/Math.max(U.value.length,1)*100}%`}function ne(e){let t=`hww-${e}`,n=`
    <defs>
      <style>
        @keyframes ${t}-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
        @keyframes ${t}-orbit { to { transform: rotate(360deg); } }
        @keyframes ${t}-pulse { 0%, 100% { opacity: .45; } 50% { opacity: 1; } }
        @keyframes ${t}-draw { 0% { stroke-dashoffset: 64; opacity: .3; } 65%, 100% { stroke-dashoffset: 0; opacity: 1; } }
        .${t}-float { animation: ${t}-float 4.2s ease-in-out infinite; }
        .${t}-orbit { transform-box: fill-box; transform-origin: center; animation: ${t}-orbit 18s linear infinite; }
        .${t}-pulse { animation: ${t}-pulse 2.4s ease-in-out infinite; }
        .${t}-draw { stroke-dasharray: 64; stroke-dashoffset: 64; animation: ${t}-draw 2.6s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) { [class*="${t}-"] { animation: none !important; } }
      </style>
    </defs>
  `,r=[`<g stroke-linejoin="round">
      <rect x="44" y="48" width="192" height="248" rx="10" style="fill: var(--erp-surface); stroke: var(--erp-border-2)" stroke-width="1.5"/>
      <rect x="70" y="80" width="92" height="9" rx="3" style="fill: var(--erp-accent-2)"/>
      <rect x="70" y="108" width="140" height="7" rx="3" fill="currentColor" opacity=".2"/>
      <rect x="70" y="128" width="112" height="7" rx="3" fill="currentColor" opacity=".14"/>
      <rect x="70" y="162" width="64" height="56" rx="6" fill="currentColor" opacity=".07"/>
      <rect x="146" y="162" width="64" height="56" rx="6" fill="currentColor" opacity=".04"/>
      <rect x="70" y="240" width="136" height="6" rx="2" fill="currentColor" opacity=".12"/>
      <g class="${t}-float">
        <circle cx="320" cy="172" r="58" style="fill: var(--erp-surface); stroke: var(--erp-accent-2)" stroke-width="4"/>
        <circle class="${t}-orbit" cx="320" cy="172" r="40" style="stroke: currentColor; stroke-dasharray: 4 8" stroke-width="1.5" opacity=".32" fill="none"/>
        <path d="M320 148v48M296 172h48" style="stroke: var(--erp-accent-2)" stroke-width="2" opacity=".75"/>
        <path d="M362 214l36 36" style="stroke: var(--erp-accent-2)" stroke-width="10" stroke-linecap="round"/>
      </g>
    </g>`,`<g stroke-linejoin="round">
      <rect x="40" y="70" width="176" height="220" rx="10" style="fill: var(--erp-surface); stroke: var(--erp-border-2)" stroke-width="1.5"/>
      <rect x="64" y="96" width="78" height="8" rx="2" fill="currentColor" opacity=".35"/>
      <circle cx="72" cy="144" r="7" style="stroke: var(--erp-text-faint)" stroke-width="1.5" fill="none"/>
      <rect x="92" y="140" width="96" height="6" rx="2" fill="currentColor" opacity=".16"/>
      <circle cx="72" cy="182" r="7" style="stroke: var(--erp-text-faint)" stroke-width="1.5" fill="none"/>
      <rect x="92" y="178" width="80" height="6" rx="2" fill="currentColor" opacity=".16"/>
      <circle cx="72" cy="220" r="7" style="stroke: var(--erp-text-faint)" stroke-width="1.5" fill="none"/>
      <rect x="92" y="216" width="88" height="6" rx="2" fill="currentColor" opacity=".16"/>
      <path d="M226 180h32" style="stroke: var(--erp-accent-2)" stroke-width="2" stroke-dasharray="4 4"/>
      <rect x="268" y="70" width="176" height="220" rx="10" style="fill: var(--erp-surface); stroke: var(--erp-accent-2)" stroke-width="1.5"/>
      <rect x="292" y="96" width="88" height="8" rx="2" style="fill: var(--erp-accent-2)"/>
      <circle class="${t}-pulse" cx="300" cy="144" r="8" style="fill: var(--erp-accent-2)"/>
      <path d="M296 144l3 3 5-6" stroke="var(--erp-on-accent)" stroke-width="2" fill="none"/>
      <rect x="318" y="140" width="98" height="6" rx="2" fill="currentColor" opacity=".2"/>
      <circle class="${t}-pulse" cx="300" cy="182" r="8" style="fill: var(--erp-accent-2); animation-delay: .3s"/>
      <path d="M296 182l3 3 5-6" stroke="var(--erp-on-accent)" stroke-width="2" fill="none"/>
      <rect x="318" y="178" width="86" height="6" rx="2" fill="currentColor" opacity=".2"/>
      <circle class="${t}-pulse" cx="300" cy="220" r="8" style="fill: var(--erp-accent-2); animation-delay: .6s"/>
      <path d="M296 220l3 3 5-6" stroke="var(--erp-on-accent)" stroke-width="2" fill="none"/>
      <rect x="318" y="216" width="94" height="6" rx="2" fill="currentColor" opacity=".2"/>
    </g>`,`<g stroke-linejoin="round">
      <rect x="36" y="54" width="408" height="252" rx="10" style="fill: var(--erp-surface); stroke: var(--erp-border-2)" stroke-width="1.5"/>
      <path d="M36 92h408" style="stroke: var(--erp-border-2)" stroke-width="1.5"/>
      <circle cx="62" cy="73" r="4" fill="currentColor" opacity=".28"/>
      <circle cx="78" cy="73" r="4" fill="currentColor" opacity=".28"/>
      <circle cx="94" cy="73" r="4" style="fill: var(--erp-accent-2)"/>
      <g class="${t}-float">
        <rect x="64" y="116" width="156" height="88" rx="6" style="fill: var(--erp-tag-bg); stroke: var(--erp-accent-2)" stroke-width="1.5"/>
        <rect x="82" y="136" width="88" height="8" rx="2" style="fill: var(--erp-accent-2)"/>
        <rect x="82" y="156" width="114" height="6" rx="2" fill="currentColor" opacity=".2"/>
        <rect x="82" y="172" width="56" height="14" rx="3" style="fill: var(--erp-accent-2)" opacity=".85"/>
      </g>
      <rect x="238" y="116" width="176" height="38" rx="6" fill="currentColor" opacity=".06"/>
      <rect x="238" y="166" width="176" height="38" rx="6" fill="currentColor" opacity=".06"/>
      <rect x="64" y="222" width="108" height="58" rx="6" fill="currentColor" opacity=".05"/>
      <rect x="184" y="222" width="108" height="58" rx="6" fill="currentColor" opacity=".05"/>
      <rect x="304" y="222" width="110" height="58" rx="6" fill="currentColor" opacity=".05"/>
    </g>`,`<g stroke-linejoin="round">
      <rect x="44" y="48" width="380" height="236" rx="10" style="fill: var(--erp-surface); stroke: var(--erp-border-2)" stroke-width="1.5"/>
      <path d="M44 84h380" style="stroke: var(--erp-border-2)" stroke-width="1.5"/>
      <circle cx="70" cy="66" r="4" style="fill: var(--erp-accent-2)"/>
      <rect x="74" y="108" width="34" height="7" rx="2" fill="currentColor" opacity=".16"/>
      <rect class="${t}-pulse" x="120" y="108" width="92" height="7" rx="2" style="fill: var(--erp-accent-2)"/>
      <rect x="74" y="132" width="34" height="7" rx="2" fill="currentColor" opacity=".16"/>
      <rect x="120" y="132" width="128" height="7" rx="2" fill="currentColor" opacity=".28"/>
      <rect x="74" y="156" width="34" height="7" rx="2" fill="currentColor" opacity=".16"/>
      <rect class="${t}-pulse" x="136" y="156" width="104" height="7" rx="2" style="fill: var(--erp-accent-2); animation-delay: .4s"/>
      <text x="318" y="186" font-family="JetBrains Mono, monospace" font-size="52" font-weight="600" style="fill: var(--erp-accent-2)" opacity=".45">&lt;/&gt;</text>
      <g class="${t}-float">
        <rect x="248" y="232" width="196" height="84" rx="8" style="fill: var(--erp-surface); stroke: var(--erp-border-2)" stroke-width="1.5"/>
        <path d="M268 258l8 7-8 7" style="stroke: var(--erp-accent-2)" stroke-width="2" fill="none" stroke-linecap="round"/>
        <rect x="286" y="261" width="96" height="6" rx="2" fill="currentColor" opacity=".32"/>
        <rect x="268" y="286" width="132" height="6" rx="2" fill="currentColor" opacity=".16"/>
      </g>
    </g>`,`<g stroke-linejoin="round">
      <rect x="52" y="54" width="212" height="248" rx="10" style="fill: var(--erp-surface); stroke: var(--erp-border-2)" stroke-width="1.5"/>
      <rect x="80" y="88" width="98" height="8" rx="2" style="fill: var(--erp-accent-2)"/>
      <circle cx="84" cy="132" r="8" style="stroke: var(--erp-accent-2)" stroke-width="1.5" fill="none"/>
      <path d="M80 132l3 3 5-6" style="stroke: var(--erp-accent-2)" stroke-width="1.5" fill="none"/>
      <rect x="104" y="128" width="120" height="7" rx="2" fill="currentColor" opacity=".22"/>
      <circle cx="84" cy="170" r="8" style="stroke: var(--erp-accent-2)" stroke-width="1.5" fill="none"/>
      <path d="M80 170l3 3 5-6" style="stroke: var(--erp-accent-2)" stroke-width="1.5" fill="none"/>
      <rect x="104" y="166" width="96" height="7" rx="2" fill="currentColor" opacity=".22"/>
      <circle cx="84" cy="208" r="8" style="stroke: var(--erp-accent-2)" stroke-width="1.5" fill="none"/>
      <path d="M80 208l3 3 5-6" style="stroke: var(--erp-accent-2)" stroke-width="1.5" fill="none"/>
      <rect x="104" y="204" width="110" height="7" rx="2" fill="currentColor" opacity=".22"/>
      <g class="${t}-float">
        <path d="M352 92l60 22v48c0 40-26 66-60 80-34-14-60-40-60-80v-48z" style="fill: var(--erp-tag-bg); stroke: var(--erp-accent-2)" stroke-width="1.5"/>
        <path class="${t}-draw" d="M326 164l16 16 30-34" style="stroke: var(--erp-accent-2); stroke-width: 5; fill: none; stroke-linecap: round; stroke-linejoin: round"/>
      </g>
    </g>`,`<g stroke-linejoin="round">
      <path d="M44 304h392" stroke="currentColor" stroke-opacity=".2" stroke-width="1.5"/>
      <rect x="64" y="236" width="38" height="68" rx="4" fill="currentColor" opacity=".14"/>
      <rect x="118" y="206" width="38" height="98" rx="4" fill="currentColor" opacity=".22"/>
      <rect x="172" y="172" width="38" height="132" rx="4" fill="currentColor" opacity=".32"/>
      <rect x="226" y="132" width="38" height="172" rx="4" style="fill: var(--erp-accent-2)"/>
      <path d="M60 272C126 230 194 192 292 118" style="stroke: var(--erp-accent-2)" stroke-width="2" stroke-dasharray="5 6" fill="none"/>
      <g class="${t}-float">
        <circle cx="354" cy="112" r="36" style="fill: var(--erp-tag-bg); stroke: var(--erp-accent-2)" stroke-width="2"/>
        <path class="${t}-draw" d="M338 112l11 11 20-22" style="stroke: var(--erp-accent-2); stroke-width: 4; fill: none; stroke-linecap: round; stroke-linejoin: round"/>
      </g>
    </g>`];return`<svg viewBox="0 0 480 360" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" fill="none">${n}${r[e%r.length]}</svg>`}function re(){let e=K.value;if(!e)return;let t=e.closest(`.erp-hww-editorial`)||e,n=Array.from(e.querySelectorAll(`.erp-hww-slide`));if(n.length<2)return;e.classList.add(`is-motion`),T.set(n,{x:64,autoAlpha:0}),T.set(n[0],{x:0,autoAlpha:1});let r=T.timeline();for(let e=1;e<n.length;e+=1)r.to(n[e-1],{x:-64,autoAlpha:0,duration:.45,ease:`power1.in`}).to(n[e],{x:0,autoAlpha:1,duration:.55,ease:`power1.out`},`>-0.05`);let i=()=>{let e=document.querySelector(`.erp-nav-shell`);return Math.round(e?.getBoundingClientRect().height||60)},a=E.create({trigger:t,start:()=>`top ${i()}px`,end:()=>`+=${Math.round(window.innerHeight*.6*(n.length-1))}`,pin:t,pinSpacing:!0,anticipatePin:1,scrub:.8,animation:r,invalidateOnRefresh:!0,onToggle:e=>{t.classList.toggle(`is-pinned`,e.isActive)}});return()=>{a.kill(),t.classList.remove(`is-pinned`),e.classList.remove(`is-motion`),T.set(n,{clearProps:`transform,opacity,visibility`})}}function ie(){let e=K.value;if(!e)return;let t=Array.from(e.querySelectorAll(`.erp-hww-slide`)),n=t.map(e=>T.from(e,{autoAlpha:0,y:18,duration:.35,ease:`power2.out`,clearProps:`transform,opacity,visibility`,scrollTrigger:{trigger:e,start:`top 88%`,once:!0}}));return()=>{n.forEach(e=>{e.scrollTrigger?.kill(),e.kill()}),T.set(t,{clearProps:`transform,opacity,visibility`})}}return n(async()=>{await a(),J=T.matchMedia(),J.add(`(min-width: 900px) and (prefers-reduced-motion: no-preference)`,re),J.add(`(max-width: 899.98px) and (prefers-reduced-motion: no-preference)`,ie);let e=()=>{X||E.refresh()};requestAnimationFrame(e),Y=window.setTimeout(e,400),document.fonts?.ready?.then(e)?.catch(()=>{})}),_(()=>{X=!0,window.clearTimeout(Y),J?.revert()}),(t,n)=>(i(),c(`section`,D,[s(`div`,O,[s(`div`,k,[l(ee,{eyebrow:H.value.section_tag||`How We Work`,title:H.value.title||`From discovery to live operations`,description:H.value.desc||`A documented implementation methodology that keeps scope clear, schedules predictable, and teams trained before launch.`},p({_:2},[W.value?{name:`actions`,fn:r(()=>[l(v,{variant:`secondary`,to:o(S)(G.value)?G.value:null,href:o(S)(G.value)?``:G.value},{default:r(()=>[s(`span`,null,g(H.value.full_process_text||`See Full Process`),1),l(o(b),{size:16,"aria-hidden":`true`})]),_:1},8,[`to`,`href`])]),key:`0`}:void 0]),1032,[`eyebrow`,`title`,`description`])]),s(`div`,{id:`erpHwwStage`,ref_key:`stageRef`,ref:K,class:`erp-hww-stage`},[(i(!0),c(d,null,e(U.value,(e,t)=>(i(),c(`article`,{key:t,class:`erp-hww-slide`,"data-step":t+1},[s(`div`,j,[s(`div`,M,[l(x,{tone:`brand`},{default:r(()=>[u(`Step `+g($(e,t)),1)]),_:2},1024),s(`span`,N,g($(e,t))+` / `+g(String(U.value.length).padStart(2,`0`)),1)]),s(`h3`,P,g(e.step_title||`Implementation Step`),1),s(`p`,F,g(e.step_desc||`Structured milestone executed alongside your internal project team.`),1),s(`div`,I,[s(`span`,{style:f({width:te(t)})},null,4)])]),s(`div`,L,[Z(e)?(i(),c(`img`,{key:0,src:e.step_image,alt:e.step_title||`Implementation step ${t+1}`,loading:`lazy`,onError:t=>Q(e.step_image)},null,40,R)):(i(),c(`div`,{key:1,class:`erp-hww-art`,"aria-hidden":`true`,innerHTML:ne(t)},null,8,z))])],8,A))),128))],512)])]))}},[[`__scopeId`,`data-v-5de948a2`]]);export{B as default};