(function () {
    'use strict';
    const M = window.MotionMath;
    const fmt = n => String(M.tidy(n)).replace('-', '−');
    const signed = n => (n > 0 ? '+' : '') + fmt(n);
    const line = (x1,y1,x2,y2,style) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${style}"/>`;
    const dot = (x,y,style,r=4.5) => `<circle cx="${x}" cy="${y}" r="${r}" class="${style}"/>`;
    const label = (x,y,text,anchor='middle',style='tick') => `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${style}">${text}</text>`;
    let serial = 0;
    function plot({ domain, range, xticks, yticks, description }, layers) {
        const clip = 'motion-clip-' + ++serial;
        const L = 42, R = 467, T = 24, B = 205;
        const x = t => L + (t-domain[0]) / (domain[1]-domain[0]) * (R-L);
        const y = p => B - (p-range[0]) / (range[1]-range[0]) * (B-T);
        const curve = (f,style) => {
            const pts = Array.from({length:121},(_,i) => {
                const t = domain[0] + i*(domain[1]-domain[0])/120;
                return (i ? 'L' : 'M')+x(t).toFixed(2)+' '+y(f(t)).toFixed(2);
            });
            return `<path class="${style}" d="${pts.join(' ')}"/>`;
        };
        return `<svg viewBox="0 0 490 247" role="img" aria-label="${description}" class="motion-plot">
          <defs><clipPath id="${clip}"><rect x="${L}" y="${T-3}" width="${R-L+2}" height="${B-T+6}"/></clipPath></defs>
          ${label(L,15,'Position (m)','start','axis-caption')}
          ${yticks.map(t=>line(L,y(t),R,y(t),'grid')+label(L-9,y(t)+4,fmt(t),'end')).join('')}
          ${xticks.map(t=>line(x(t),T,x(t),B,'grid')+label(x(t),B+17,fmt(t))).join('')}
          ${line(L,B,R,B,'axis')}${line(L,T,L,B,'axis')}${label(R,241,'Time (s)','end','axis-caption')}
          <g clip-path="url(#${clip})">${layers({x,y,curve})}</g></svg>`;
    }
    function cart(x,y) {
        return `<g transform="translate(${x} ${y})"><path class="cart-body" d="M-15 -13h26l6 8v5h-33v-8z"/><path class="cart-window" d="M-11 -10h18l4 5h-22z"/>${dot(-9,2,'wheel',3.6)}${dot(10,2,'wheel',3.6)}</g>`;
    }
    function frames() {
        const rail = (seconds,p,height) => {
            const X = m => 53 + 23*m;
            return `<g>${label(35,height-32,`FRAME · ${seconds} s`,'start','frame-label')}${label(452,height-32,p+' m','end','frame-value')}
                ${line(40,height+6,448,height+6,'rail')}${[0,4,8,12,16].map(n=>line(X(n),height+6,X(n),height+12,'axis')+label(X(n),height+29,fmt(n))).join('')}${cart(X(p),height)}</g>`;
        };
        return `<svg viewBox="0 0 490 208" class="frame-art" role="img" aria-label="The same cart appears at the 0 metre mark at time 0 and the 16 metre mark at time 4 seconds.">${rail(0,0,59)}${line(28,106,462,106,'grid')}${rail(4,16,157)}</svg>`;
    }
    function paths(frame) {
        return plot({domain:[0,4],range:[0,17],xticks:[0,1,2,3,4],yticks:[0,4,8,12,16],description:'Two position traces share both endpoints. Run A is a straight line and run B bends upward.'},({x,y,curve})=>{
            let shapes = curve(M.uniform,'candidate') + curve(M.position,'trace');
            if (frame !== null) {
                shapes += line(x(frame),y(0),x(frame),y(17),'construction') + dot(x(frame),y(M.uniform(frame)),'amber-point',6) + dot(x(frame),y(M.position(frame)),'trace-point',4.5);
            }
            return shapes;
        });
    }
    function tangent(state) {
        const domain=[1.75,4.16], range=[2,18.25];
        return plot({domain,range,xticks:[2,2.5,3,3.5,4],yticks:[3,6,9,12,15,18],description:'Position versus time, with a fixed measurement at 3 seconds and 9 metres. The camera buttons select nearby points. The tangent handle sets a one-second rise.'},({x,y,curve})=>{
            let shapes = curve(M.position,'trace');
            const h = state.offset;
            if (h !== null && h !== 0) {
                const s = M.sample(h);
                shapes += line(x(3),y(9),x(s.t),y(9),'construction')+line(x(s.t),y(9),x(s.t),y(s.position),'construction');
                shapes += curve(t=>9+s.rate*(t-3),'candidate') + dot(x(s.t),y(s.position),'amber-point',5.5);
            }
            shapes += line(x(4),y(range[0]),x(4),y(range[1]),'ruler')+dot(x(3),y(9),'trace-point',6.5);
            if(state.slope !== null) shapes += curve(t=>9+state.slope*(t-3),'proposal')+dot(x(4),y(9+state.slope),'handle',8);
            return shapes;
        });
    }
    function capture(h, exposed) {
        const px = e => 245 + 6.5*e;
        const error = M.tidy(M.forecast(h).error*100);
        return `<svg viewBox="0 0 490 160" role="img" class="frame-art" aria-label="The capture band extends ten centimetres in each direction from the predicted position. ${exposed ? `The cart falls ${error} centimetres beyond the prediction.` : 'The actual cart position is hidden.'}">
            ${label(29,23,'Offset from the predicted position','start','axis-caption')}
            <rect class="capture-band" x="${px(-10)}" y="51" width="${px(10)-px(-10)}" height="51" rx="5"/>
            ${line(44,100,447,100,'rail')}${line(px(0),44,px(0),110,'proposal')}
            ${[-30,-20,-10,0,10,20,30].map(n=>line(px(n),100,px(n),108,'axis')+label(px(n),129,signed(n))).join('')}
            ${label(px(30),150,'cm','end','axis-caption')}${exposed?cart(px(error),89):''}
            </svg>`;
    }
    function turnGraph(width, mode) {
        return plot({domain:[0,4],range:[0,9],xticks:[0,1,2,3,4],yticks:[0,2,4,6,8],description:'A cart goes in straight lines from (0, 2) to (2, 8) and back to (4, 2).'},({x,y,curve})=>{
            let parts=curve(M.turn,'trace');
            if(mode){
                const a=mode==='right'?2:2-width, b=mode==='left'?2:2+width;
                parts+=line(x(a),y(M.turn(a)),x(b),y(M.turn(b)),'window-line')+dot(x(a),y(M.turn(a)),'amber-point')+dot(x(b),y(M.turn(b)),'amber-point');
            }
            return parts+dot(x(2),y(8),'trace-point');
        });
    }
    function slopeAtPointer(svg,event) {
        const transform=svg.getScreenCTM();
        if(!transform) return null;
        const local=new DOMPoint(event.clientX,event.clientY).matrixTransform(transform.inverse());
        if(local.x < 42 || local.x > 480 || local.y < 15 || local.y > 212) return null;
        const height=2+(205-local.y)*(18.25-2)/(205-24);
        return Math.max(-6,Math.min(9,Math.round((height-9)*4)/4));
    }
    window.MotionGraphics={frames,paths,tangent,capture,turnGraph,slopeAtPointer,fmt,signed};
})();
