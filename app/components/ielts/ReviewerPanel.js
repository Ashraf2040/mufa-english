'use client';
import {useState} from 'react';
import {reviewerBand} from '../../lib/ieltsScore';
const commonWriting=['Coherence and cohesion','Lexical resource','Grammatical range and accuracy'];
const speaking=['Fluency and coherence','Lexical resource','Grammatical range and accuracy','Pronunciation'];
export default function ReviewerPanel({writing,speaking:audio,onBands,aiEnabled}) {
  const [entered,setEntered]=useState({});
  const [reviewed,setReviewed]=useState({});
  const blocks=[['task1','Writing Task 1',['Task achievement',...commonWriting]],['task2','Writing Task 2',['Task response',...commonWriting]],['speech','Speaking (all parts)',speaking]];
  const canWrite=['task1','task2'].every(k=>writing[k]?.text?.trim());
  const canSpeak=audio.length===8;
  function calculate() {
    const nums=key=>blocks.find(row=>row[0]===key)[2].map((_,i)=>entered[`${key}${i}`] === undefined || entered[`${key}${i}`] === '' ? NaN : Number(entered[`${key}${i}`]));
    onBands({writing:canWrite&&reviewed.writing?reviewerBand([...nums('task1'),...nums('task2')],'writing'):null,speaking:canSpeak&&reviewed.speaking?reviewerBand(nums('speech'),'speaking'):null});
  }
  return <details className="card"><summary><b>Human reviewer workspace (optional)</b></summary>
    <p>Use this on the same device with a teacher experienced in IELTS assessment. Hand them this screen to read and listen. MUFA does not provide, verify or pay an examiner. Review and scores stay in this session.</p>
    <p>The reviewer should apply the published IELTS descriptors. Enter whole-band criteria below. MUFA calculates practice estimates only. {aiEnabled ? 'Writing and Speaking estimates can contribute to an overall practice estimate.' : 'There is no overall band.'}</p>
    {!canWrite && <p>Writing scoring requires a draft for both tasks.</p>}
    {!canSpeak && <p>Speaking scoring requires recordings for all eight prompts, including Part 2. Missing audio cannot be marked from text.</p>}
    {blocks.filter(([key])=>key==='speech'?canSpeak:canWrite).map(([key,label,criteria])=><fieldset key={key} style={{margin:'12px 0',border:'1px solid var(--line)',minWidth:0}}><legend>{label}</legend>
      {key==='speech'?audio.map(({label,url},i)=><div key={label}><p>{i+1}. {label}</p><audio controls preload="none" src={url} style={{maxWidth:'100%'}} /></div>):<details><summary>Read prompt and learner’s answer</summary><p>{writing[key].prompt}</p>{writing[key].chart && <table><caption>{writing[key].chart.title}</caption><thead><tr><th scope="col">Country</th>{writing[key].chart.series.map(year=><th key={year} scope="col">{year}</th>)}</tr></thead><tbody>{writing[key].chart.rows.map(row=><tr key={row.label}><th scope="row">{row.label}</th>{row.values.map((value,i)=><td key={i}>{value}%</td>)}</tr>)}</tbody></table>}<p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{writing[key].text}</p></details>}
      {criteria.map((c,i)=><label key={c} style={{display:'block',margin:'8px 0'}}>{c}<select className="input" value={entered[`${key}${i}`]??''} onChange={e=>{setEntered({...entered,[`${key}${i}`]:e.target.value});onBands(null);}}><option value="">Not evaluated</option>{Array.from({length:10},(_,n)=><option key={n}>{n}</option>)}</select></label>)}
    </fieldset>)}
    {[['writing',canWrite,'both Writing responses'],['speaking',canSpeak,'all Speaking recordings']].filter(row=>row[1]).map(([key,,label])=><label style={{display:'block',margin:'8px 0'}} key={key}><input type="checkbox" checked={!!reviewed[key]} onChange={e=>{setReviewed({...reviewed,[key]:e.target.checked});onBands(null);}} /> I reviewed {label} using the IELTS criteria.</label>)}
    {(canWrite||canSpeak)&&<button className="btn block" onClick={calculate}>Calculate reviewer-entered estimates</button>}
  </details>;
    }
