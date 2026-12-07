(() => {
  const DATA_URL = "https://aikstockdata.com/data/public/quotes.json";
  const HISTORY_URL = code => "https://aikstockdata.com/data/public/s/" + code + "_history.json";
  const money = n => Number(n || 0).toLocaleString("ko-KR");
  const pct = n => (n >= 0 ? "+" : "") + Number(n || 0).toFixed(2) + "%";
  const pick = (o, keys) => { for (const k of keys) if (o && o[k] !== undefined && o[k] !== null && o[k] !== "") return o[k]; return null; };
  const norm = o => ({
    code: String(pick(o, ["종목코드","srtnCd","isuSrtCd","code","ticker"]) || "").padStart(6,"0"),
    name: String(pick(o, ["종목명","itmsNm","name_ko","name","isuKorNm"]) || ""),
    market: String(pick(o, ["mrktCtg","market","marketType"]) || ""),
    date: String(pick(o, ["basDt","as_of","date"]) || ""),
    price: Number(pick(o, ["clpr","close","price"]) || 0),
    change: Number(pick(o, ["fltRt","change_pct","changeRate"]) || 0),
    volume: Number(pick(o, ["trqu","volume"]) || 0),
    turnover: Number(pick(o, ["trPrc","trading_value","turnover"]) || 0),
    cap: Number(pick(o, ["mrktTotAmt","market_cap","marketCap"]) || 0)
  });
  const findRows = data => {
    if (Array.isArray(data)) return data;
    for (const k of ["rows","items","data","stocks","list","results"]) if (Array.isArray(data?.[k])) return data[k];
    return [];
  };
  const card = document.createElement("section");
  card.className = "card wide"; card.id = "kospiScanner";
  card.innerHTML = '<div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap"><div><h2 style="margin-bottom:4px">KOSPI 전 종목 자동 스크리너</h2><div class="muted" id="ksStatus">시세 데이터를 불러오는 중입니다.</div></div><button id="ksReload">새로고침</button></div><div class="result" id="ksMetrics"></div><div class="fields" style="margin-top:14px"><div><label for="ksSort">정렬 기준</label><select id="ksSort"><option value="score">종합 스코어</option><option value="change">등락률</option><option value="turnover">거래대금</option><option value="cap">시가총액</option></select></div><div><label for="ksSearch">종목 검색</label><input id="ksSearch" placeholder="종목명 또는 6자리 코드"></div></div><div class="tablewrap" style="margin-top:12px"><table><thead><tr><th>순위</th><th>종목</th><th>종가</th><th>등락률</th><th>거래대금</th><th>시가총액</th><th>분석점수</th><th>신호</th></tr></thead><tbody id="ksRows"><tr><td colspan="8" class="muted">데이터 수신 대기 중</td></tr></tbody></table></div><div class="actions"><button class="secondary" id="ksTop20">상위 20개 기술지표 분석</button><button class="secondary" id="ksExport">전체 KOSPI CSV</button></div><div id="ksTech" style="margin-top:14px"></div><p class="footer">데이터: 한국주식데이터 공개 시세(금융위원회 공공데이터 가공). 전 영업일 확정 종가(T+1)이며 실시간 시세가 아닙니다. 분석 점수는 등락률·거래대금·시가총액의 상대평가이며 투자 추천이 아닙니다.</p>';
  const main=document.querySelector("main.wrap"), notice=main?.querySelector(".notice");
  if(notice) notice.insertAdjacentElement("afterend",card);
  let all=[],sorted=[],latestDate="";
  const scoreRows=rows=>{
    const rank=(arr,val)=>{const s=[...arr].sort((a,b)=>a-b);let lo=0,hi=s.length;while(lo<hi){const m=(lo+hi)>>1;if(s[m]<=val)lo=m+1;else hi=m;}return s.length?lo/s.length*100:0;};
    const changes=rows.map(x=>x.change),turns=rows.map(x=>Math.log10(Math.max(1,x.turnover))),caps=rows.map(x=>Math.log10(Math.max(1,x.cap)));
    return rows.map(x=>{const ch=rank(changes,x.change),tv=rank(turns,Math.log10(Math.max(1,x.turnover))),mc=rank(caps,Math.log10(Math.max(1,x.cap)));const score=Math.round(ch*.55+tv*.35+mc*.10);return {...x,score,signal:score>=80?"강한 상대강도":score>=65?"관심":score>=45?"중립":"약세"};});
  };
  const render=()=>{
    const q=(document.getElementById("ksSearch")?.value||"").trim().toLowerCase(),key=document.getElementById("ksSort")?.value||"score";
    const filtered=sorted.filter(x=>!q||x.name.toLowerCase().includes(q)||x.code.includes(q)).sort((a,b)=>b[key]-a[key]);
    document.getElementById("ksRows").innerHTML=filtered.slice(0,100).map((x,i)=>'<tr><td>'+(i+1)+'</td><td><b>'+x.name+'</b><br><small class="muted">'+x.code+'</small></td><td>'+money(x.price)+'원</td><td class="'+(x.change>=0?"positive":"negative")+'">'+pct(x.change)+'</td><td>'+money(x.turnover)+'</td><td>'+(x.cap/1e12).toFixed(2)+'조</td><td><b>'+x.score+'</b></td><td>'+x.signal+'</td></tr>').join("")||'<tr><td colspan="8" class="muted">검색 결과가 없습니다.</td></tr>';
  };
  async function load(){
    const status=document.getElementById("ksStatus");status.textContent="KOSPI 전체 종목 시세를 수집하고 있습니다…";document.getElementById("ksReload").disabled=true;
    try{
      const res=await fetch(DATA_URL,{cache:"no-store"});if(!res.ok)throw new Error("시세 서버 응답 오류: "+res.status);
      const data=await res.json(),raw=findRows(data);if(!raw.length)throw new Error("시세 데이터의 종목 목록 형식을 확인할 수 없습니다.");
      all=raw.map(norm).filter(x=>x.code.length===6&&x.name&&x.price>0&&x.market.toUpperCase().includes("KOSPI"));
      if(!all.length)throw new Error("KOSPI 종목 데이터가 없습니다. 데이터 형식 또는 시장 구분을 확인해 주세요.");
      latestDate=all.map(x=>x.date).filter(Boolean).sort().at(-1)||pick(data,["as_of","basDt","date"])||"기준일 미상";
      sorted=scoreRows(all).sort((a,b)=>b.score-a.score);
      const up=all.filter(x=>x.change>0).length,down=all.filter(x=>x.change<0).length,flat=all.length-up-down,totalTurn=all.reduce((s,x)=>s+x.turnover,0);
      document.getElementById("ksMetrics").innerHTML='<div class="metric"><small>수집 종목</small><strong>'+all.length.toLocaleString()+'개</strong></div><div class="metric"><small>상승 / 하락 / 보합</small><strong><span class="positive">'+up+'</span> / <span class="negative">'+down+'</span> / '+flat+'</strong></div><div class="metric"><small>합산 거래대금</small><strong>'+(totalTurn/1e12).toFixed(1)+'조원</strong></div>';
      status.textContent='기준일 '+latestDate+' · KOSPI '+all.length+'개 종목 · 수신 완료';render();
    }catch(e){status.textContent="데이터 수집 실패: "+e.message;document.getElementById("ksRows").innerHTML='<tr><td colspan="8" class="negative">'+e.message+' · 잠시 후 다시 시도해 주세요.</td></tr>';}
    finally{document.getElementById("ksReload").disabled=false;}
  }
  const avg=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:0;
  const rsi=closes=>{if(closes.length<15)return null;let g=0,l=0;for(let i=closes.length-14;i<closes.length;i++){const d=closes[i]-closes[i-1];if(d>0)g+=d;else l-=d;}return l===0?100:100-100/(1+g/Math.max(l,1e-9));};
  async function tech(){
    const box=document.getElementById("ksTech"),picks=sorted.slice(0,20);box.innerHTML='<p class="muted">상위 20개 종목의 일별 종가·거래량 이력을 분석하고 있습니다. 잠시 기다려 주세요.</p>';
    const results=await Promise.all(picks.map(async x=>{try{
      const r=await fetch(HISTORY_URL(x.code));if(!r.ok)throw new Error("history "+r.status);const h=await r.json(),cols=h.columns||[],rows=h.rows||[],ci=cols.indexOf("close"),vi=cols.indexOf("volume");if(ci<0||rows.length<20)throw new Error("이력 부족");
      const c=rows.map(z=>Number(Array.isArray(z)?z[ci]:z.close)).filter(Number.isFinite),v=rows.map(z=>Number(Array.isArray(z)?z[vi]:z.volume)||0);
      const last=c.at(-1),ma20=avg(c.slice(-20)),ma60=c.length>=60?avg(c.slice(-60)):null,ret20=c.length>=21?(last/c.at(-21)-1)*100:null,ret60=c.length>=61?(last/c.at(-61)-1)*100:null,vr=avg(v.slice(-5))/Math.max(1,avg(v.slice(-25,-5))),rr=rsi(c);
      let s=0;s+=last>ma20?20:0;s+=ma60!==null&&last>ma60?15:0;s+=ma60!==null&&ma20>ma60?15:0;s+=ret20!==null?(ret20>5?20:ret20>0?15:ret20>-5?8:0):0;s+=rr!==null?(rr>=50&&rr<=68?15:rr>=40&&rr<50?10:rr>68?7:3):0;s+=vr>=1.5?15:vr>=1.1?12:vr>=.8?8:3;
      return {...x,ma20,ma60,ret20,ret60,vr,rsi:rr,techScore:Math.round(s)};
    }catch(e){return {...x,techError:e.message};}}));
    const ok=results.filter(x=>x.techScore!==undefined).sort((a,b)=>b.techScore-a.techScore);
    const rowsHtml=ok.length?ok.map(x=>'<tr><td>'+x.name+' ('+x.code+')</td><td class="'+(x.ret20>=0?"positive":"negative")+'">'+pct(x.ret20)+'</td><td class="'+(x.ret60>=0?"positive":"negative")+'">'+pct(x.ret60)+'</td><td>'+money(x.ma20)+' / '+(x.ma60?money(x.ma60):"-")+'</td><td>'+(x.rsi?.toFixed(1)??"-")+'</td><td>'+x.vr.toFixed(2)+'배</td><td><b>'+x.techScore+'</b></td></tr>').join(""):'<tr><td colspan="7">기술 이력을 불러오지 못했습니다.</td></tr>';box.innerHTML='<h3 style="font-size:16px">상위 20개 기술적 분석</h3><div class="muted">점수: 추세 50 · 20일 수익률 20 · RSI 15 · 거래량 15. 과거 종가 기준이며 수정주가가 아닐 수 있습니다.</div><div class="tablewrap"><table><thead><tr><th>종목</th><th>20일 수익률</th><th>60일 수익률</th><th>MA20 / MA60</th><th>RSI14</th><th>거래량비</th><th>기술점수</th></tr></thead><tbody>'+rowsHtml+'</tbody></table></div><p class="muted">이력 분석 성공 '+ok.length+'/20개 · 일부 종목은 데이터 제공 여부에 따라 누락될 수 있습니다.</p>';
  }
  document.getElementById("ksReload").addEventListener("click",load);
  document.getElementById("ksSort").addEventListener("change",render);
  document.getElementById("ksSearch").addEventListener("input",render);
  document.getElementById("ksTop20").addEventListener("click",tech);
  document.getElementById("ksExport").addEventListener("click",()=>{const cols=["code","name","price","change","turnover","cap","score","signal"];const csv="\ufeff"+[cols.join(","),...sorted.map(x=>cols.map(k=>'"'+String(x[k]??"").replace(/"/g,'""')+'"').join(","))].join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));a.download="KOSPI_screen_"+latestDate+".csv";a.click();URL.revokeObjectURL(a.href);});
  load();
})();