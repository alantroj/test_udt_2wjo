let allQuestions=[],quiz=[],answers={},index=0;
const LOAD_CATEGORY='Ładunki, udźwig i stateczność';
const TEST_SIZE=15;
const $=id=>document.getElementById(id);
const sections=['home','quiz','result'];
function show(id){sections.forEach(s=>$(s).classList.toggle('hidden',s!==id));window.scrollTo({top:0,behavior:'smooth'});}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function sampleStratified(pool,n){
 const groups={};pool.forEach(q=>(groups[q.category]??=[]).push(q));
 const total=pool.length,chosen=[];
 const quotas=Object.entries(groups).map(([cat,g])=>({cat,g,quota:Math.floor(n*g.length/total),rem:(n*g.length/total)%1}));
 quotas.sort((a,b)=>b.rem-a.rem);
 let left=n-quotas.reduce((s,x)=>s+x.quota,0);
 quotas.forEach((x,i)=>{if(i<left)x.quota++;});
 quotas.forEach(x=>chosen.push(...shuffle(x.g).slice(0,x.quota)));
 if(chosen.length<n){const used=new Set(chosen.map(q=>q.id));chosen.push(...shuffle(pool.filter(q=>!used.has(q.id))).slice(0,n-chosen.length));}
 return shuffle(chosen).slice(0,n);
}
function getPool(){return allQuestions.filter(q=>q.correct&&q.options&&Object.keys(q.options).length===4);}
async function init(){
 try{
  const r=await fetch('assets/questions.json');allQuestions=await r.json();
  const pool=getPool(),loadPool=pool.filter(q=>q.category===LOAD_CATEGORY);
  $('totalQuestions').textContent=allQuestions.length;
  $('readyQuestions').textContent=pool.length;
  $('startBtn').disabled=loadPool.length<2||pool.length-loadPool.length<13;
  $('startBtn').textContent=$('startBtn').disabled?'Za mało pytań z kluczem':'Rozpocznij trening →';
 }catch(e){$('startBtn').disabled=true;$('startBtn').textContent='Nie udało się wczytać bazy';}
}
function start(){
 const pool=getPool();
 const loadPool=shuffle(pool.filter(q=>q.category===LOAD_CATEGORY)).slice(0,2);
 const otherPool=pool.filter(q=>q.category!==LOAD_CATEGORY);
 quiz=shuffle([...loadPool,...sampleStratified(otherPool,13)]).map(q=>({...q,shuffled:shuffle(Object.entries(q.options).map(([key,text])=>({key,text})))}));
 answers={};index=0;render();show('quiz');
}
function render(){
 const q=quiz[index],answered=Object.prototype.hasOwnProperty.call(answers,q.id);
 $('category').textContent=q.category;
 $('qCounter').textContent=`Pytanie ${index+1} z ${quiz.length}`;
 $('questionText').textContent=q.stem;
 $('progressFill').style.width=((index+1)/quiz.length*100)+'%';
 const im=$('questionImage');
 const showCalculationImage=q.category===LOAD_CATEGORY&&q.needs_illustration===true&&(q.calculation===true||q.is_calculation===true);
 if(showCalculationImage&&q.image){im.src=q.image;im.classList.remove('hidden');}
 else{im.classList.add('hidden');im.removeAttribute('src');}
 const box=$('answers');box.innerHTML='';
 q.shuffled.forEach((o,i)=>{
  const b=document.createElement('button');
  b.className='answer';
  if(answered){
   b.disabled=true;
   if(o.key===q.correct)b.classList.add('correct');
   if(o.key===answers[q.id]&&answers[q.id]!==q.correct)b.classList.add('incorrect');
   if(o.key===answers[q.id])b.classList.add('selected');
  }
  const l=document.createElement('span');l.className='letter';l.textContent=String.fromCharCode(65+i);
  const t=document.createElement('span');t.textContent=o.text;b.append(l,t);
  if(!answered)b.onclick=()=>{answers[q.id]=o.key;render();};
  box.append(b);
 });
 const feedback=$('answerFeedback');feedback.classList.add('hidden');feedback.classList.remove('feedback-good','feedback-bad');feedback.textContent='';
 if(answered){
  const good=answers[q.id]===q.correct;
  feedback.textContent=good?'Poprawna odpowiedź!':`Niepoprawna odpowiedź. Prawidłowo: ${q.options[q.correct]}`;
  feedback.classList.add(good?'feedback-good':'feedback-bad');feedback.classList.remove('hidden');
 }
 $('prevBtn').disabled=index===0;
 $('nextBtn').textContent=index===quiz.length-1?'Zakończ i sprawdź':'Dalej →';
 $('dots').innerHTML=quiz.map(q=>`<span class="dot ${Object.prototype.hasOwnProperty.call(answers,q.id)?'done':''}"></span>`).join('');
}
function finish(){
 const score=quiz.filter(q=>answers[q.id]===q.correct).length;
 $('scorePercent').textContent=Math.round(score/quiz.length*100)+'%';
 $('scorePoints').textContent=`${score} / ${quiz.length} poprawnych`;
 $('resultMessage').textContent=score>=12?'Dobry wynik! W tym treningu uzyskałeś co najmniej 80%.':'Warto powtórzyć materiał i spróbować ponownie.';
 const review=$('review');review.innerHTML='';
 quiz.forEach((q,i)=>{
  const good=answers[q.id]===q.correct,div=document.createElement('div');div.className='review-item '+(good?'good':'bad');
  const title=document.createElement('b');title.textContent=`${i+1}. ${q.stem}`;
  const details=document.createElement('small');const chosenText=answers[q.id]?q.options[answers[q.id]]:'Brak odpowiedzi';
  details.textContent=`Twoja odpowiedź: ${chosenText}. Poprawna wg roboczego klucza: ${q.options[q.correct]}.`;
  div.append(title,details);review.append(div);
 });
 show('result');
}
$('startBtn').onclick=start;
$('prevBtn').onclick=()=>{if(index>0){index--;render();}};
$('nextBtn').onclick=()=>{if(index<quiz.length-1){index++;render();}else finish();};
$('quitBtn').onclick=()=>{if(confirm('Zakończyć trening i przejść do wyniku?'))finish();};
$('againBtn').onclick=start;$('homeBtn').onclick=()=>show('home');
init();