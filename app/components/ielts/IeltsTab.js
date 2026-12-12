'use client';
import { useEffect, useState } from 'react';
import { IELTS_LISTENING } from '../../data/ieltsListening';
import { IELTS_READING } from '../../data/ieltsReading';
import { IELTS_WRITING } from '../../data/ieltsWriting';
import { gradeListening,gradeReading } from '../../lib/ieltsScore';
import ListeningSection from './ListeningSection';
import ReadingSection from './ReadingSection';
import WritingSection,{WritingFeedback} from './WritingSection';
import SpeakingSection from './SpeakingSection';
import ReviewerPanel from './ReviewerPanel';
const skills=['Listening','Reading','Writing','Speaking'];
const labels=['4 audio parts • 40 questions','3 texts • 40 questions','Chart report and essay','Interview, cue card and discussion'];

function ObjectiveReview({name,result,sections}) {
  return <div className="card">
    <h3>{name}</h3><p><b>{result.raw}/{result.total}</b> correct · {result.attempted} answered</p>
    <p>{result.reference === null ? result.attempted ? 'Below the published comparison range.' : 'No answers submitted.' : <>Published IELTS conversion reference: <b>Band {result.reference}</b></>}</p>
    <details><summary>Review answers and explanations</summary>{sections.flatMap(section=>section.questions).map((q,i)=><p key={q.id}><b>{i+1}. {result.results[i].ok?'Correct':result.results[i].attempted?'Incorrect':'Unanswered'}</b><br/>{q.prompt}<br/>Answer: {q.kind==='mcq'?q.options[q.answer]:q.kind==='tfng'?q.answer:q.accept[0]}<br/><span className="muted">{q.explain}</span></p>)}</details>
  </div>;
}
export default function IeltsTab({onReport,onHome,activeRef}) {
  const [view,setView]=useState('hub'), [skill,setSkill]=useState(-1), [part,setPart]=useState(-1);
  const [result,setResult]=useState({}), [bands,setBands]=useState(null), [audio,setAudio]=useState([]);
  useEffect(()=>{
    if(!result.speaking) {setAudio([]);return;}
    const urls=result.speaking.map(({label,blob})=>({label,url:URL.createObjectURL(blob)}));
    setAudio(urls);
    return ()=>urls.forEach(x=>URL.revokeObjectURL(x.url));
  },[result.speaking]);
  useEffect(()=>{ window.scrollTo(0,0); },[view,part]);
  useEffect(()=>{
    const active=['mock','between','practice'].includes(view);
    activeRef.current=active;
    if(!active)return;
    const warn=e=>{e.preventDefault();e.returnValue='';};
    window.addEventListener('beforeunload',warn);
    return ()=>{activeRef.current=false;window.removeEventListener('beforeunload',warn);};
  },[view,activeRef]);
  const change=v=>{setView(v);window.scrollTo(0,0);};
  const hub=()=>{setResult({});setBands(null);setSkill(-1);setPart(-1);change('hub');};
  const mock=view==='mock';
  const inPractice=view==='practice';
  const save=(key,value)=>{setResult(prev=>({...prev,[key]:value}));if(skill===3)change('result');else{setSkill(skill+1);change('between');}window.scrollTo(0,0);};
  function print() {
    const text=r=>`${r.raw}/${r.total} correct${r.reference===null ? '' : ` (published reference conversion: Band ${r.reference})`}`;
    onReport({title:'Academic IELTS-style practice',score:null,rows:[['Listening',text(result.listening)],['Reading',text(result.reading)],['Writing',bands?.writing!=null?`Reviewer-entered practice estimate: ${bands.writing}`:`${result.writing.reviews.task1.words} words (Task 1), ${result.writing.reviews.task2.words} words (Task 2); no reviewer estimate`],['Speaking',bands?.speaking!=null?`Reviewer-entered practice estimate: ${bands.speaking}`:'No reviewer estimate'],['Overall band','Not provided']],footer:'Original MUFA practice material. Reference conversions are not calibrated predictions or official IELTS results.'});
  }
  return <section aria-label="IELTS Preparation">
    {view==='hub'?<button className="btn ghost btn-sm" onClick={onHome}>← Home</button>:<button className="btn ghost btn-sm" onClick={()=>{if(!['mock','between'].includes(view)||window.confirm('End this practice mock? Answers and recordings from this attempt will be lost.')) hub();}}>← IELTS Preparation</button>}
    <div style={{marginTop:12}}>
      {view==='hub' && <>
        <div className="card" style={{border:'2px solid var(--teal)',background:'linear-gradient(150deg, var(--card), var(--tint))'}}>
          <span className="pill">Academic • Original practice</span>
          <h2>IELTS Preparation</h2><p>Practise all four skills and try a timed Academic-style mock inside MUFA. These are original practice questions, not past exam questions.</p>
          <button className="btn coral block" onClick={()=>change('brief')}>Start the practice mock</button>
        </div>
        <div className="card"><h3>Practise one skill</h3><div className="level-grid">{skills.map((label,i)=><button key={label} className="level-card" onClick={()=>{setSkill(i);setPart(-1);change('practice');}}><span className="lname">{label}</span><div className="small">{labels[i]}</div></button>)}</div></div>
        <div className="card"><h3>What your result means</h3><p>Listening and Reading are marked item by item. MUFA shows the published IELTS raw-score conversion as a reference, not as a prediction: this original test has not been calibrated. Writing and Speaking have self-review guides. A human reviewer can add practice estimates on this device. There is no overall band.</p></div>
      </>}
      {view==='brief'&&<div className="card"><h2>Academic-style practice mock</h2><ol>
        <li>Listening: four recordings, one play each.</li><li>Reading: 40 questions, up to 60 minutes.</li><li>Writing: two tasks in a shared 60 minutes.</li><li>Speaking: three parts with optional private playback.</li>
      </ol><p>MUFA holds your IELTS answers only in this session. Do not reload or leave the tab during the attempt. If you have already used the skill practice, you will recognise these questions.</p><p>Allow about 22 minutes for the audio, plus your preview time and two minutes to review. The recordings are synthetic, and this is not a calibrated IELTS test.</p><button className="btn block" onClick={()=>{setSkill(0);setResult({});change('mock');}}>Begin Listening</button></div>}
      {view==='between'&&<div className="card"><h3>Next: {skills[skill]}</h3><p>The previous section is complete. Start when you are ready.</p><button className="btn block" onClick={()=>change('mock')}>Begin {skills[skill]}</button></div>}
      {mock && <p className="notice"><b>Practice mock</b> · Section {skill+1} of 4: {skills[skill]}</p>}
      {inPractice&&part===-1&&skill<2&&<div className="card"><h3>{skills[skill]} practice</h3>{(skill===0?IELTS_LISTENING:IELTS_READING).map((item,i)=><button key={item.part} className="btn ghost block" style={{marginBottom:8}} onClick={()=>setPart(i)}>{item.title}</button>)}</div>}
      {(mock||inPractice)&&<>
        {skill===0 && (mock||part>=0) && <ListeningSection mode={view} partIndex={mock?0:part} onComplete={a=>save('listening',gradeListening(a))} onExit={hub} />}
        {skill===1 && (mock||part>=0) && <ReadingSection mode={view} passageIndex={part} onComplete={a=>save('reading',gradeReading(a))} onExit={hub} />}
        {skill===2 && <WritingSection mode={view} onComplete={w=>save('writing',w)} onExit={hub}/>}
        {skill===3 && <SpeakingSection mode={view} onComplete={n=>save('speaking',n)} onExit={hub}/>}
      </>}
      {view==='result'&&<>
        <div className="card"><h2>Your practice result</h2><p>There is no overall band. Raw scores show how many answers you got right on this MUFA test. The IELTS conversions are reference points, not predictions. Any Writing or Speaking estimates are supplied by a human reviewer, not by MUFA or IELTS.</p></div>
        <ObjectiveReview name="Listening" result={result.listening} sections={IELTS_LISTENING}/><ObjectiveReview name="Reading" result={result.reading} sections={IELTS_READING}/>
        <WritingFeedback reviews={result.writing.reviews}/><div className="card"><h3>Speaking</h3><p>{result.speaking.length ? `You recorded ${result.speaking.length} prompts. ` : ''}Pronunciation, fluency and speaking proficiency were not graded. Use the review prompts in speaking practice to guide your next attempt.</p></div>
        <ReviewerPanel writing={Object.fromEntries(Object.entries(result.writing.drafts).map(([k,text])=>[k,{text,...IELTS_WRITING[k]}]))} speaking={audio} onBands={setBands} />
        {bands && <div className="card" role="status"><h3>Reviewer-entered practice estimates</h3><p>Writing: {bands.writing??'Not evaluated'} · Speaking: {bands.speaking??'Not evaluated'}</p><p>No overall band. These are human reviewer inputs, not official IELTS scores.</p></div>}
        <button className="btn block" onClick={print}>Print practice report</button>
      </>}
    </div>
  </section>;
}
