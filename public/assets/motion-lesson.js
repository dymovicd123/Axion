(function () {
    'use strict';
    const M = window.MotionMath, G = window.MotionGraphics;
    const $ = id => document.getElementById(id);
    const chapters = ['average','limit','tangent','assessment'];
    const practice = {camera:'average',tangent:'secant',gate:'predict'};
    const defaults = {chapter:'average',claim:null,frame:null,trace:null,offset:null,offsets:[],slope:null,horizon:0.1,trials:[],turnMode:'both',turnWidth:0.5,
        reportRate:null,reportCorner:null,reason:'',tea:'',certainty:null,feedback:{},submitted:null,views:{}};
    function mount(api) {
        const key='axion-notebook-missing-velocity', storage=window.AxionStorage || localStorage;
        const sampleMode = location.protocol === 'file:' || document.body.dataset.supplement === 'true';
        let saved;
        try { saved=JSON.parse(storage.getItem(key) || '{}'); } catch { saved={}; }
        const s={...defaults,...saved};
        let status=null, loadIssue='', assessmentPending=false;
        const pending=new Set();
        const versions={camera:0,tangent:0,gate:0,report:0};
        const persist=()=>{try{storage.setItem(key,JSON.stringify(s));}catch{}};
        function say(id,message,correct=false) {
            const target=$(id);
            target.textContent=message || '';
            target.dataset.kind=correct?'ok':'try';
        }
        function remember(name,value) {
            const target = ['claim','frame','trace'].includes(name)?'camera':['slope','offset'].includes(name)?'tangent':name==='horizon'?'gate':'report';
            if(s[name]!==value){
                s[name]=value;
                versions[target]++;
                if(target==='report') s.submitted=null;
                else delete s.feedback[target];
            }
            persist();
        }
        function group(container,items,action) {
            const node=$(container);
            for(const [value,label] of items){
                const b=document.createElement('button'); b.type='button'; b.textContent=label;
                b.dataset.option=String(value); b.addEventListener('click',()=>action(value)); node.append(b);
            }
        }
        function pressed(container,value){
            for(const b of $(container).querySelectorAll('button')) b.setAttribute('aria-pressed',String(b.dataset.option===String(value)));
        }
        function picks(){
            document.querySelectorAll('[data-choices]').forEach(group=>{
                group.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(s[group.dataset.choices]===b.dataset.value)));
            });
        }
        function verdict(id) {
            const v=s.feedback[id]; say(id+'-feedback',v?.feedback,Boolean(v?.correct));
        }
        function showCamera(){
            const predicted=Boolean(s.claim), t=s.frame;
            $('camera-graph').innerHTML=predicted?G.paths(t):G.frames();
            if(predicted) $('camera-graph').insertAdjacentHTML('beforeend','<div class="legend"><span><i class="candidate-key"></i>A · steady run</span><span><i class="trace-key"></i>B · gaining speed</span></div>');
            $('camera-controls').hidden=!predicted;
            say('claim-feedback',!predicted?'':s.claim==='average'?'16 m in 4 s gives 4 m/s on average. Two possible runs fit. Inspect a frame where their positions differ.':s.claim==='instant'?'That is possible for the steady run. Could the curved run leave the same two photographs? Choose a time between them.':'Compare these two runs. Each starts at 0 m and finishes at 16 m. Inspect a frame that can distinguish them.',s.claim==='average');
            pressed('frame-buttons',t);
            $('frame-reading').textContent=t===null?'Choose a time. The recovered image will give a position to compare with the two traces.'
                :`At ${t} s the recovered frame reads ${M.position(t)} m. Run A predicts ${M.uniform(t)} m and run B predicts ${M.position(t)} m.` + (t===0 || t===4?' Both paths fit this frame.':'');
            $('trace-decision').hidden=!predicted || t===null;
            $('camera-notes').hidden=!s.views.camera;
            verdict('camera'); picks();
        }
        function showSlope(){
            $('slope-graph').innerHTML=G.tangent(s);
            const rows=M.windows.map(h=>{
                const value=offset=>s.offsets.includes(offset)?G.fmt(M.sample(offset).rate):'—';
                return `<tr><td>${G.fmt(h)}</td><td>${value(-h)}</td><td>${value(h)}</td></tr>`;
            });
            $('slope-table').innerHTML=rows.join('');
            for(const id of ['before-buttons','after-buttons']) pressed(id,s.offset);
            $('same-frame').setAttribute('aria-pressed',String(s.offset===0));
            const a=s.offset===null?null:M.sample(s.offset);
            $('slope-reading').textContent=!a?'A reading adds its secant slope to the comparison table.'
                :a.h===0?'The two points coincide. The displacement and the elapsed time are both zero. There is no secant slope to measure.'
                :`At ${G.fmt(a.t)} s the cart is at ${G.fmt(a.position)} m. Measured from the anchor: ${G.signed(a.displacement)} m ÷ ${G.signed(a.h)} s = ${G.fmt(a.rate)} m/s.`;
            if(document.activeElement!==$('slope-value')) $('slope-value').value=s.slope??'';
            $('slope-notes').hidden=!s.views.tangent; verdict('tangent');
        }
        function showGate(){
            const h=s.horizon, data=M.forecast(h), seen=s.trials.includes(h);
            $('gate-graph').innerHTML=G.capture(h,seen); pressed('horizon-buttons',h);
            $('forecast-line').textContent=`Aim at 9 m + (6 m/s × ${h} s) = ${G.fmt(data.prediction)} m.`;
            $('gate-reading').textContent=seen?`Recorded at ${G.fmt(data.actual)} m, ${G.fmt(data.error*100)} cm past the aim point.`:'The position will appear when you take the frame.';
            $('expose').hidden=seen;
            $('gate-table').innerHTML=M.horizons.map(v=>{
                const known=s.trials.includes(v), e=M.forecast(v).error;
                return `<tr><td>+${v.toFixed(2)} s</td><td>${known?G.fmt(e*100)+' cm':'—'}</td><td>${known?(e<=M.tolerance?'Yes':'No'):'—'}</td></tr>`;
            }).join('');
            $('gate-notes').hidden=!s.views.gate; verdict('gate');
        }
        function showTurn(){
            $('turn-graph').innerHTML=G.turnGraph(s.turnWidth,s.turnMode); pressed('turn-buttons',s.turnMode);
            const a=s.turnMode==='right'?2:2-s.turnWidth, b=s.turnMode==='left'?2:2+s.turnWidth;
            const dy=M.tidy(M.turn(b)-M.turn(a)), dt=M.tidy(b-a);
            $('turn-reading').textContent=`From ${a} to ${b} s: ${G.signed(dy)} m ÷ ${G.fmt(dt)} s = ${G.signed(dy/dt)} m/s.`;
            $('turn-width').textContent=s.turnWidth===0.5?'Narrow the time window':'Widen the time window';
            $('turn-reason').value=s.reason; $('tea-estimate').value=s.tea;
            picks();
            for(const id of ['rate','slope','corner']){
                const row=s.submitted?.results?.find(r=>r.id===id); say(id+'-result',row?.feedback,row?.correct);
            }
            say('report-feedback',s.submitted?s.submitted.passed?'Report accepted. You distinguished an average from a two-sided derivative and used a local rate in a new setting.':`Review the evidence beside the decisions that need another look. ${s.submitted.score} of 3 accepted.`:'',Boolean(s.submitted?.passed));
        }
        const draws={average:showCamera,limit:showSlope,tangent:showGate,assessment:showTurn};
        function badge(){
            const done=[Boolean(status?.practice?.average?.solved || s.views.camera),Boolean(status?.practice?.secant?.solved || s.views.tangent),Boolean(status?.practice?.predict?.solved || s.views.gate),Boolean(status?.completed || status?.latestAssessment?.passed || s.submitted?.passed)];
            const links=document.querySelectorAll('.invest-map a');
            links.forEach((link,i)=>{link.classList.toggle('finished',done[i]);link.querySelector('.chapter-no').textContent=done[i]?'✓':String(i+1);link.setAttribute('aria-label',link.textContent.replace(/^[✓1-4]/,'').trim()+(done[i]?', completed':''));});
            const short = `${done.slice(0,3).filter(Boolean).length}/3 investigations · ${done[3]?'Transfer passed':'Transfer open'}`;
            $('invest-progress').textContent=sampleMode?short+' · Optional exploration (not graded)':loadIssue || short;
        }
        function chapter(id,focus=false){
            if(!chapters.includes(id)) id='average';
            s.chapter=id; persist();
            chapters.forEach(ch=>{$(ch).hidden=ch!==id;});
            document.querySelectorAll('.invest-map a').forEach(a=>{if(a.hash==='#'+id)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current');});
            draws[id](); badge();
            if(focus){const title=$(id).querySelector('h2'); title.focus({preventScroll:true}); $(id).scrollIntoView({block:'start'});}
        }
        function answerFor(activity){
            if(activity==='camera') return {claim:s.claim,frame:s.frame,trace:s.trace};
            if(activity==='tangent') return {offsets:[...s.offsets],slope:s.slope};
            return {horizon:s.horizon,trials:[...s.trials]};
        }
        async function check(activity,button){
            if(pending.has(activity)) return;
            pending.add(activity);button.disabled=true;
            const rev=versions[activity], answer={...answerFor(activity),format:'investigation'};
            try{
                const result=sampleMode?M.grade(activity,answer):await api('/practice',{id:practice[activity],answer});
                if(result.status) status=result.status;
                if(result.correct) s.views[activity]=true;
                if(versions[activity]===rev) s.feedback[activity]={correct:result.correct,feedback:result.feedback};
                persist();draws[s.chapter]();badge();
            }catch{say(activity+'-feedback','Your work is still here. The server could not check it. Try again when the connection returns.');}
            finally{button.disabled=false;pending.delete(activity);}
        }
        async function report(){
            if(assessmentPending) return;
            const missing=!s.reportRate?'reportRate':!s.reportCorner?'reportCorner':!s.reason?'turn-reason':s.tea===''?'tea-estimate':!s.certainty?'certainty':null;
            if(missing){
                say('report-feedback','Complete the highlighted decision before submitting.');
                const control=$(missing)||document.querySelector('[data-choices="'+missing+'"] button');control.focus();return;
            }
            const revision=versions.report, button=$('submit-report');assessmentPending=true;button.disabled=true;
            const answers={rate:{format:'investigation',value:s.reportRate},slope:{format:'investigation',estimate:s.tea,certainty:s.certainty},corner:{format:'investigation',value:s.reportCorner,reason:s.reason}};
            try{
                let response;
                if(sampleMode){
                    const results=Object.entries(answers).map(([id,val])=>({id,...M.grade({rate:'report-rate',slope:'report-forecast',corner:'report-corner'}[id],val)}));
                    const score=results.filter(r=>r.correct).length;
                    response={results,score,passed:score===results.length};
                }else response=await api('/assessment',{answers});
                if(response.status) status=response.status;
                if(versions.report===revision) s.submitted={results:response.results.map(({id,feedback,correct})=>({id,feedback,correct})),score:response.score,passed:response.passed};
                persist();showTurn();badge();
            }catch{say('report-feedback','Your report is still here. The server could not check it. Try submitting again.');}
            finally{assessmentPending=false;button.disabled=false;}
        }
        document.querySelectorAll('[data-choices] button').forEach(b=>{
            const name=b.closest('[data-choices]').dataset.choices;
            b.addEventListener('click',()=>{remember(name,b.dataset.value);draws[s.chapter]();});
        });
        group('frame-buttons',[0,1,2,3,4].map(t=>[t,t+' s']),v=>{remember('frame',v);showCamera();});
        function measure(h){
            if(h && !s.offsets.includes(h)) s.offsets.push(h);
            remember('offset',h); showSlope();
        }
        group('before-buttons',M.windows.map(h=>[-h,G.fmt(3-h)+' s']),measure);
        group('after-buttons',[...M.windows].reverse().map(h=>[h,G.fmt(3+h)+' s']),measure);
        $('same-frame').onclick=()=>measure(0);
        $('slope-value').oninput=e=>{const value=e.target.valueAsNumber;remember('slope',Number.isFinite(value)&&value>=-6&&value<=9?value:null);showSlope();};
        $('slope-graph').onclick=e=>{
            const svg=e.currentTarget.querySelector('svg'), m=G.slopeAtPointer(svg,e);
            if(m!==null){remember('slope',m);$('slope-value').value=m;showSlope();}
        };
        group('horizon-buttons',M.horizons.map(h=>[h,'+'+h.toFixed(2)+' s']),v=>{remember('horizon',v);showGate();});
        $('expose').onclick=()=>{if(!s.trials.includes(s.horizon))s.trials.push(s.horizon);delete s.feedback.gate;versions.gate++;persist();showGate();};
        group('turn-buttons',[['left','Before'],['both','Both sides'],['right','After']],v=>{s.turnMode=v;persist();showTurn();});
        $('turn-width').onclick=()=>{s.turnWidth=s.turnWidth===0.5?0.1:0.5;persist();showTurn();};
        $('turn-reason').onchange=e=>{remember('reason',e.target.value);showTurn();};
        $('tea-estimate').oninput=e=>{remember('tea',e.target.value);for(const key of ['report-feedback','rate-result','corner-result','slope-result'])say(key,'');};
        document.querySelectorAll('[data-check]').forEach(b=>b.onclick=()=>check(b.dataset.check,b));
        $('submit-report').onclick=report;
        window.addEventListener('hashchange',()=>chapter(location.hash.slice(1),true));
        const landing=location.hash.slice(1) || (new URLSearchParams(location.search).get('mode')==='labs'?'limit':s.chapter);
        chapter(landing);
        if(!sampleMode) api().then(data=>{status=data;badge();}).catch(()=>{loadIssue='Account progress could not be retrieved. Reload to reconnect.';badge();});
    }
    window.MotionLesson={mount};
})();
