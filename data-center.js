/* AI Trading Intelligence — automatic public-data center
 * Source: aikstockdata.com public FSC/DART-derived snapshots.
 * Quotes are T+1 settled closes, never intraday prices.
 */
(()=>{"use strict";
const BASE="https://aikstockdata.com/data/public/";
const $=(s,r=document)=>r.querySelector(s);
const fmt=(v)=>{if(v===null||v===undefined||v==="")return "—";const n=Number(v);return Number.isFinite(n)?n.toLocaleString("ko-KR"):String(v)};
const pct=(v)=>{const n=Number(v);return Number.isFinite(n)?n.toFixed(2)+"%":"—"};
const pick=(o,...ks)=>{for(const k of ks)if(o&&o[k]!==undefined&&o[k]!==null)return o[k];return null};
const rowsOf=(x)=>Array.isArray(x)?x:(x&&Array.isArray(x.data)?x.data:(x&&Array.isArray(x.rows)?x.rows:(x&&Array.isArray(x.items)?x.items:[])));
const esc=(s)=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const style=document.createElement("style");
style.textContent=`
#ati-dc{position:fixed;z-index:99999;right:14px;bottom:14px;width:min(760px,calc(100vw - 28px));max-height:min(82vh,820px);background:#101827;color:#e8eef8;border:1px solid #34445c;border-radius:14px;box-shadow:0 16px 55px #0009;font:13px/1.45 system-ui,-apple-system,sans-serif;overflow:hidden}
#ati-dc *{box-sizing:border-box}#ati-dc button,#ati-dc input,#ati-dc select{font:inherit}#ati-dc button{cursor:pointer;border:1px solid #42536b;background:#1c2a3d;color:#e8eef8;border-radius:7px;padding:7px 10px}
#ati-dc button:hover{background:#293d58}#ati-dc .head{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;background:#172337;border-bottom:1px solid #34445c}
#ati-dc .head strong{font-size:15px}#ati-dc .body{padding:12px;overflow:auto;max-height:calc(min(82vh,820px) - 52px)}
#ati-dc .muted{color:#9fb0c8}#ati-dc .bar{display:flex;gap:7px;flex-wrap:wrap;align-items:center;margin-bottom:10px}
#ati-dc input,#ati-dc select{background:#0d1522;color:#e8eef8;border:1px solid #40516a;border-radius:7px;padding:8px;min-width:0}
#ati-dc input{flex:1;min-width:130px}#ati-dc .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin:10px 0}
#ati-dc .stat{background:#1a293d;border:1px solid #34445c;border-radius:9px;padding:9px}.stat b{display:block;font-size:16px;margin-top:3px}
#ati-dc .tabs{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}#ati-dc .tabs button.active{background:#31547b;border-color:#6b9bd0}
#ati-dc .tablewrap{overflow:auto;max-height:330px;border:1px solid #34445c;border-radius:8px}
#ati-dc table{border-collapse:collapse;width:100%;white-space:nowrap;font-variant-numeric:tabular-nums}#ati-dc th,#ati-dc td{padding:7px 9px;border-bottom:1px solid #2b3a50;text-align:right}
#ati-dc th{position:sticky;top:0;background:#1a293d;color:#b9c9df}#ati-dc th:first-child,#ati-dc td:first-child{text-align:left}
#ati-dc tr[data-code]{cursor:pointer}#ati-dc tr[data-code]:hover{background:#20334b}
#ati-dc .pos{color:#ff7f87}#ati-dc .neg{color:#78aaff}#ati-dc .detail{margin-top:10px;padding:11px;background:#18263a;border:1px solid #34445c;border-radius:9px}
#ati-dc .detailgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.detailgrid div{padding:6px;background:#0e1928;border-radius:6px}
#ati-dc .detailgrid small{display:block;color:#9fb0c8}#ati-dc a{color:#8fc5ff}#ati-dc .status{margin:8px 0;color:#a8bad2}
@media(max-width:520px){#ati-dc{right:7px;bottom:7px;width:calc(100vw - 14px)}#ati-dc .stats{grid-template-columns:repeat(2,1fr)}#ati-dc .detailgrid{grid-template-columns:repeat(2,1fr)}}
`;
document.head.appendChild(style);
const root=document.createElement("section");root.id="ati-dc";root.innerHTML=`
<div class="head"><strong>AI Trading Intelligence · 자동 데이터 센터</strong><div><button id="ati-refresh">새로고침</button> <button id="ati-min">접기</button></div></div>
<div class="body" id="ati-body">
<div class="muted">공개 시세·재무·공시 데이터를 직접 조회합니다. 시세는 T+1 확정 종가이며 실시간이 아닙니다.</div>
<div class="stats"><div class="stat"><span class="muted">기준일</span><b id="ati-date">조회 중</b></div><div class="stat"><span class="muted">수집 종목</span><b id="ati-count">—</b></div><div class="stat"><span class="muted">KOSPI</span><b id="ati-kospi">—</b></div><div class="stat"><span class="muted">KOSDAQ</span><b id="ati-kosdaq">—</b></div></div>
<div class="bar"><input id="ati-search" placeholder="종목명 또는 종목코드 검색"><select id="ati-market"><option value="ALL">전체 시장</option><option>KOSPI</option><option>KOSDAQ</option><option>KONEX</option></select><select id="ati-sort"><option value="value">거래대금순</option><option value="cap">시가총액순</option><option value="change">등락률순</option><option value="volume">거래량순</option></select><button id="ati-csv">CSV 저장</button></div>
<div class="tabs"><button class="active" data-tab="quotes">전 종목 시세</button><button data-tab="disclosures">주요 공시</button><button data-tab="rankings">성장·신고가 랭킹</button></div>
<div id="ati-status" class="status">데이터를 불러오는 중입니다.</div><div id="ati-content"></div><div id="ati-detail"></div>
<div class="muted" style="margin-top:10px">출처: 한국주식데이터(aikstockdata.com) — 금융위원회 공공데이터·금융감독원 DART 가공 데이터. 수급(외국인·기관·연기금)은 이 공개 피드에 포함되지 않아 별도 연동 대상입니다. <a href="https://data.krx.co.kr/contents/MDC/MDI/outerLoader/index.cmd?screenId=MDCSTAT023" target="_blank" rel="noopener">KRX 개별종목 투자자별 거래실적</a></div>
</div>`;
document.body.appendChild(root);
let quotes=[],disclosures=[],rankings=null,active="quotes",selected=null,lastDate="";
async function get(path){const r=await fetch(BASE+path,{cache:"no-store"});if(!r.ok)throw new Error(path+" HTTP "+r.status);return r.json()}
function normalize(q){return {code:String(pick(q,"code","종목코드","srtnCd","isuSrtCd")??"").padStart(6,"0"),name:pick(q,"name_ko","종목명","itmsNm","name")??"",market:String(pick(q,"market","mrktCtg","시장")??"").toUpperCase(),close:Number(pick(q,"close","clpr","종가")||0),change:Number(pick(q,"change","vs","전일대비")||0),changePct:Number(pick(q,"change_pct","fltRt","등락률")||0),open:Number(pick(q,"open","mkp","시가")||0),high:Number(pick(q,"high","hipr","고가")||0),low:Number(pick(q,"low","lopr","저가")||0),volume:Number(pick(q,"volume","trqu","거래량")||0),value:Number(pick(q,"value_traded","trPrc","거래대금")||0),cap:Number(pick(q,"market_cap_krw","mrktTotAmt","시가총액")||0),raw:q}}
function showStatus(s){$("#ati-status").textContent=s}
function renderStats(){const k=quotes.filter(x=>x.market.includes("KOSPI")),d=quotes.filter(x=>x.market.includes("KOSDAQ"));$("#ati-date").textContent=lastDate||"—";$("#ati-count").textContent=fmt(quotes.length);$("#ati-kospi").textContent=fmt(k.length);$("#ati-kosdaq").textContent=fmt(d.length)}
function currentRows(){const q=$("#ati-search").value.trim().toLowerCase(),m=$("#ati-market").value,sort=$("#ati-sort").value;let a=quotes.filter(x=>(m==="ALL"||x.market.includes(m))&&(!q||x.name.toLowerCase().includes(q)||x.code.includes(q)));a.sort((x,y)=>(y[{value:"value",cap:"cap",change:"changePct",volume:"volume"}[sort]]||0)-(x[{value:"value",cap:"cap",change:"changePct",volume:"volume"}[sort]]||0));return a}
function renderQuotes(){const a=currentRows().slice(0,300);$("#ati-content").innerHTML='<div class="muted">검색 결과 '+fmt(currentRows().length)+'종목 · 화면에는 상위 300종목 표시</div><div class="tablewrap"><table><thead><tr><th>종목</th><th>시장</th><th>종가</th><th>등락률</th><th>거래량</th><th>거래대금(억)</th><th>시총(억)</th></tr></thead><tbody>'+a.map(x=>'<tr data-code="'+esc(x.code)+'"><td>'+esc(x.name)+' <span class="muted">'+esc(x.code)+'</span></td><td>'+esc(x.market)+'</td><td>'+fmt(x.close)+'</td><td class="'+(x.changePct>0?"pos":x.changePct<0?"neg":"")+'">'+pct(x.changePct)+'</td><td>'+fmt(x.volume)+'</td><td>'+fmt(Math.round(x.value/1e8))+'</td><td>'+fmt(Math.round(x.cap/1e8))+'</td></tr>').join("")+'</tbody></table></div>';$("#ati-content").querySelectorAll("tr[data-code]").forEach(tr=>tr.addEventListener("click",()=>loadDetail(tr.dataset.code)))}
function renderDisclosures(){const a=rowsOf(disclosures);$("#ati-content").innerHTML='<div class="tablewrap"><table><thead><tr><th>접수일</th><th>종목</th><th>공시 유형</th><th>요약</th><th>중요도</th></tr></thead><tbody>'+a.slice(0,150).map(x=>'<tr><td>'+esc(pick(x,"rcept_dt","date")||"—")+'</td><td>'+esc(pick(x,"name","corp_name")||"—")+'</td><td>'+esc(pick(x,"label","report_nm")||"—")+'</td><td style="text-align:left;white-space:normal;min-width:180px">'+esc(pick(x,"meaning","fact","summary")||"—")+'</td><td>'+fmt(pick(x,"score"))+'</td></tr>').join("")+'</tbody></table></div>'}
function renderRankings(){const r=rankings||{};const groups=[["성장 TOP",r.growth_top8],["조용한 실적주",r.quiet_top],["52주 신고가",r.hi52],["상승·하락 상위",r.movers]];$("#ati-content").innerHTML=groups.map(([t,v])=>'<div class="detail"><b>'+t+'</b><div style="margin-top:6px;white-space:pre-wrap;overflow-wrap:anywhere">'+esc(JSON.stringify(v??"데이터 없음",null,2))+'</div></div>').join("")}
function render(){if(active==="quotes")renderQuotes();else if(active==="disclosures")renderDisclosures();else renderRankings()}
async function loadDetail(code){selected=code;const q=quotes.find(x=>x.code===code);$("#ati-detail").innerHTML='<div class="detail">종목 상세 데이터 조회 중…</div>';try{const [d,h]=await Promise.all([get("s/"+code+".json"),get("s/"+code+"_history.json")]);const fin=d.financials||d.finance||{};const quote=d.quote||{};const hist=rowsOf(h);const fields=Object.entries(fin).slice(0,18).map(([k,v])=>'<div><small>'+esc(k)+'</small><b>'+esc(typeof v==="object"?JSON.stringify(v):fmt(v))+'</b></div>').join("");const recent=(d.disclosures||[]).slice(0,5);$("#ati-detail").innerHTML='<div class="detail"><b>'+esc(d.name_ko||q?.name||code)+' ('+esc(code)+')</b> <span class="muted">· 개별 종목 상세</span><div class="detailgrid" style="margin-top:8px"><div><small>종가</small><b>'+fmt(pick(quote,"close")??q?.close)+'</b></div><div><small>기준일</small><b>'+esc(d.as_of||lastDate)+'</b></div><div><small>과거 일봉</small><b>'+fmt(hist.length)+'건</b></div>'+fields+'</div><div style="margin-top:8px"><a target="_blank" rel="noopener" href="https://dart.fss.or.kr/dsab001/main.do?autoSearch=true&textCrpNm='+encodeURIComponent(d.name_ko||q?.name||code)+'">DART 공시 검색</a> · <a target="_blank" rel="noopener" href="https://aikstockdata.com/data/public/s/'+code+'_history.json">일봉 원본 JSON</a></div></div>'}catch(e){$("#ati-detail").innerHTML='<div class="detail">상세 데이터 조회 실패: '+esc(e.message)+'</div>'}}
async function refresh(){showStatus("시세·공시·랭킹 데이터 조회 중…");try{const [q,d,r]=await Promise.all([get("quotes.json"),get("disclosures.json").catch(()=>({data:[]})),get("rankings.json").catch(()=>({}))]);quotes=rowsOf(q).map(normalize).filter(x=>x.code&&x.name);disclosures=rowsOf(d);rankings=r;lastDate=pick(q,"basDt_iso","as_of","basDt")||pick(q,"date")||"기준일 확인 필요";renderStats();render();showStatus("수집 완료 · 시세 "+fmt(quotes.length)+"종목 · 공시 "+fmt(disclosures.length)+"건 · "+lastDate+" · T+1 종가")}catch(e){showStatus("데이터 조회 오류: "+e.message+" (원본 서버 또는 브라우저 CORS 확인 필요)")}}
$("#ati-refresh").addEventListener("click",refresh);$("#ati-min").addEventListener("click",()=>{$("#ati-body").hidden=!$("#ati-body").hidden;$("#ati-min").textContent=$("#ati-body").hidden?"펼치기":"접기"});
["ati-search","ati-market","ati-sort"].forEach(id=>$("#"+id).addEventListener(id==="ati-search"?"input":"change",()=>active==="quotes"&&renderQuotes()));
root.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>{active=b.dataset.tab;root.querySelectorAll("[data-tab]").forEach(x=>x.classList.toggle("active",x===b));render()}));
$("#ati-csv").addEventListener("click",()=>{const a=currentRows(),cols=["code","name","market","close","changePct","volume","value","cap"];const csv=[cols.join(","),...a.map(x=>cols.map(k=>'"'+String(x[k]??"").replace(/"/g,'""')+'"').join(","))].join("\n");const u=URL.createObjectURL(new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}));const l=document.createElement("a");l.href=u;l.download="ati_quotes_"+(lastDate||"latest")+".csv";l.click();URL.revokeObjectURL(u)});
refresh();
})();